import type { PoolClient } from "pg";
import type { OrderStatus, PaymentStatus } from "../../common/constants/domain-values";
import { AppError } from "../../exceptions/app-error";
import { orderRepository } from "../../repository/order.repository";
import {
  assertOrderStatusTransition,
  assertPaymentStatusTransition,
} from "../../domain/order/order-status-transitions";
import { buildVnpayPaymentUrl } from "./vnpay.service";
import {
  generateGatewayTxnRef,
  parseOrderIdFromTxnRef,
  verifyVnpaySecureHash,
} from "./vnpay.utils";
import type { VnpayIpnResult, VnpayVerifyResult } from "./payment.types";

async function applyVerifiedVnpayResult(
  query: Record<string, string>,
): Promise<{
  orderId: string | undefined;
  isSuccess: boolean;
  message: string;
}> {
  const txnRef = query.vnp_TxnRef;
  const orderId = txnRef ? parseOrderIdFromTxnRef(txnRef) : null;
  const responseCode = query.vnp_ResponseCode;
  const transactionNo = query.vnp_TransactionNo ?? null;
  const amountCents = parseInt(query.vnp_Amount ?? "0", 10);
  const amount = amountCents / 100;

  if (!orderId) {
    return { orderId: undefined, isSuccess: false, message: "Thiếu mã giao dịch" };
  }

  const order = await orderRepository.findOrderById(orderId);
  if (!order) {
    return { orderId, isSuccess: false, message: "Không tìm thấy đơn hàng" };
  }

  if (order.paymentMethod !== "vnpay") {
    return { orderId, isSuccess: false, message: "Đơn không thanh toán qua VNPAY" };
  }

  const expected = Number(order.totalAfterDiscountAndShipping);
  if (!Number.isFinite(amount) || Math.round(amount) !== Math.round(expected)) {
    return { orderId, isSuccess: false, message: "Số tiền không khớp" };
  }

  const isGatewaySuccess = isVnpayGatewaySuccess(query);

  if (order.paymentStatus === "paid" && isGatewaySuccess) {
    return { orderId, isSuccess: true, message: "Đơn đã được xác nhận trước đó" };
  }
  if (order.paymentStatus === "paid" && !isGatewaySuccess) {
    return { orderId, isSuccess: true, message: "Đơn đã thanh toán" };
  }
  if (order.paymentStatus === "failed" && !isGatewaySuccess && order.status === "cancelled") {
    return { orderId, isSuccess: false, message: "Giao dịch đã được ghi nhận" };
  }

  await orderRepository.runTransaction(async (tx: PoolClient) => {
    const freshRes = await tx.query<{
      paymentStatus: string; status: string; totalAfterDiscountAndShipping: number; confirmedAt: Date | null;
    }>(
      `SELECT payment_status AS "paymentStatus", status,
              total_after_discount_and_shipping AS "totalAfterDiscountAndShipping",
              confirmed_at AS "confirmedAt"
       FROM "order" WHERE order_id = $1 LIMIT 1`,
      [orderId],
    );
    const fresh = freshRes.rows[0];
    if (!fresh) return;
    if (isGatewaySuccess && fresh.paymentStatus === "paid") return;
    if (!isGatewaySuccess && fresh.paymentStatus === "failed") return;

    let pendingTxId: string | null = null;

    if (txnRef) {
      const res = await tx.query<{ id: string }>(
        `SELECT payment_transaction_id AS "id" FROM payment_transaction
         WHERE gateway_txn_ref = $1 AND order_id = $2 LIMIT 1`,
        [txnRef, orderId],
      );
      pendingTxId = res.rows[0]?.id ?? null;
    }

    if (!pendingTxId) {
      const res = await tx.query<{ id: string }>(
        `SELECT payment_transaction_id AS "id" FROM payment_transaction
         WHERE order_id = $1 AND gateway = 'vnpay' AND status = 'pending'
         ORDER BY created_at DESC LIMIT 1`,
        [orderId],
      );
      pendingTxId = res.rows[0]?.id ?? null;
    }

    const txStatus = isGatewaySuccess ? "succeeded" : "failed";
    const payStatus: PaymentStatus = isGatewaySuccess ? "paid" : "failed";
    const ordStatus: OrderStatus = isGatewaySuccess ? "confirmed" : "cancelled";

    if (pendingTxId) {
      await tx.query(
        `UPDATE payment_transaction
         SET status = $1, transaction_no = $2, response_code = $3, raw_response = $4
         WHERE payment_transaction_id = $5`,
        [txStatus, transactionNo, responseCode ?? null, JSON.stringify(query), pendingTxId],
      );
    } else {
      await tx.query(
        `INSERT INTO payment_transaction
           (order_id, gateway, gateway_txn_ref, amount, status, transaction_no, response_code, raw_response)
         VALUES ($1, 'vnpay', $2, $3, $4, $5, $6, $7)`,
        [orderId, txnRef ?? null, fresh.totalAfterDiscountAndShipping, txStatus, transactionNo, responseCode ?? null, JSON.stringify(query)],
      );
    }

    if (isGatewaySuccess) {
      assertPaymentStatusTransition(fresh.paymentStatus as PaymentStatus, "paid");
      assertOrderStatusTransition(fresh.status as OrderStatus, "confirmed");
      await tx.query(
        `UPDATE "order" SET payment_status = 'paid', status = 'confirmed',
                            payment_transaction_id = $1, paid_at = NOW(),
                            confirmed_at = COALESCE(confirmed_at, NOW()), updated_at = NOW()
         WHERE order_id = $2`,
        [transactionNo, orderId],
      );
    } else {
      assertPaymentStatusTransition(fresh.paymentStatus as PaymentStatus, "failed");
      assertOrderStatusTransition(fresh.status as OrderStatus, "cancelled");
      await tx.query(
        `UPDATE "order" SET payment_status = 'failed', status = 'cancelled',
                            payment_transaction_id = $1, cancelled_at = NOW(), updated_at = NOW()
         WHERE order_id = $2`,
        [transactionNo, orderId],
      );
    }

    await tx.query(
      `INSERT INTO order_payment_history (order_id, status, transaction_id, amount, method, response_data)
       VALUES ($1, $2, $3, $4, 'vnpay', $5)`,
      [orderId, payStatus, transactionNo, amount, JSON.stringify(query)],
    );

    await tx.query(
      `INSERT INTO order_status_history (order_id, status, note)
       VALUES ($1, $2, $3)`,
      [
        orderId, ordStatus,
        isGatewaySuccess ? "VNPAY payment succeeded" : `VNPAY failed: ${responseCode}`,
      ],
    );
  });

  return {
    orderId,
    isSuccess: isGatewaySuccess,
    message: isGatewaySuccess ? "Paid" : "Failed",
  };
}

const isVnpayGatewaySuccess = (query: Record<string, string>): boolean => {
  if (query.vnp_ResponseCode !== "00") return false;
  const txStatus = query.vnp_TransactionStatus;
  return !txStatus || txStatus === "00";
};

const mapPaymentStatusLabel = (status: PaymentStatus): string => {
  switch (status) {
    case "paid": return "PAID";
    case "failed": return "FAILED";
    case "pending": return "PENDING";
    case "unpaid": return "UNPAID";
    default: return status.toUpperCase();
  }
};

export const paymentService = {
  async createVnpayPaymentUrlForOrder(
    orderId: string,
    amount: number,
    orderCode: string,
    clientIp?: string,
    existingTxnRef?: string | null,
  ): Promise<string> {
    const txnRef = existingTxnRef ?? generateGatewayTxnRef(orderId);
    return buildVnpayPaymentUrl(txnRef, amount, orderCode, clientIp);
  },

  async createPendingVnpayTransactionInTx(
    tx: PoolClient,
    orderId: string,
    amount: number,
  ): Promise<string> {
    const txnRef = generateGatewayTxnRef(orderId);
    await orderRepository.createPaymentTransaction(tx, {
      orderId,
      gateway: "vnpay",
      gatewayTxnRef: txnRef,
      amount,
      status: "pending",
    });
    return txnRef;
  },

  async verifyVnpayQuery(query: Record<string, string>): Promise<VnpayVerifyResult> {
    const validSignature = verifyVnpaySecureHash(query);
    if (!validSignature) {
      return {
        success: false, validSignature: false,
        paymentStatus: "INVALID", message: "Chữ ký thanh toán không hợp lệ", gatewaySuccess: false,
      };
    }

    const txnRef = query.vnp_TxnRef;
    const orderId = txnRef ? parseOrderIdFromTxnRef(txnRef) : null;
    const responseCode = query.vnp_ResponseCode;
    const gatewaySuccess = isVnpayGatewaySuccess(query);
    const transactionId = query.vnp_TransactionNo;
    const amountCents = parseInt(query.vnp_Amount ?? "0", 10);

    if (!orderId) {
      return {
        success: false, validSignature: true,
        paymentStatus: "INVALID", message: "Mã tham chiếu giao dịch không hợp lệ", gatewaySuccess,
      };
    }

    let order = await orderRepository.findOrderById(orderId);
    if (!order) {
      return {
        success: false, validSignature: true,
        paymentStatus: "NOT_FOUND", orderId, message: "Không tìm thấy đơn hàng", gatewaySuccess,
      };
    }

    const unsettled = order.paymentStatus === "pending" || order.paymentStatus === "unpaid";
    if (unsettled) {
      await applyVerifiedVnpayResult(query);
      order = (await orderRepository.findOrderById(orderId)) ?? order;
    }

    const dbStatus = mapPaymentStatusLabel(order.paymentStatus as PaymentStatus);
    const amount = amountCents / 100;

    if (gatewaySuccess && order.paymentStatus === "paid") {
      return {
        success: true, validSignature: true, paymentStatus: "PAID", orderId,
        orderCode: order.code,
        transactionId: transactionId ?? order.paymentTransactionId ?? undefined,
        amount, message: "Thanh toán đã xác nhận", gatewaySuccess: true,
      };
    }

    if (gatewaySuccess && order.paymentStatus === "pending") {
      return {
        success: true, validSignature: true, paymentStatus: "PENDING", orderId,
        orderCode: order.code, transactionId, amount,
        message: "Đã nhận thanh toán, chờ xác nhận", gatewaySuccess: true,
      };
    }

    if (!gatewaySuccess) {
      return {
        success: false, validSignature: true,
        paymentStatus: order.paymentStatus === "paid" ? "PAID" : "FAILED",
        orderId, orderCode: order.code, transactionId, amount,
        message: `Thanh toán thất bại (mã: ${responseCode ?? "không xác định"})`,
        gatewaySuccess: false,
      };
    }

    return {
      success: gatewaySuccess, validSignature: true, paymentStatus: dbStatus,
      orderId, orderCode: order.code, transactionId, amount,
      message: "Đã xác minh thanh toán", gatewaySuccess,
    };
  },

  async handleVnpayIpn(query: Record<string, string>): Promise<VnpayIpnResult> {
    if (!verifyVnpaySecureHash(query)) {
      return { rspCode: "97", message: "Invalid signature" };
    }

    const txnRef = query.vnp_TxnRef;
    const orderId = txnRef ? parseOrderIdFromTxnRef(txnRef) : null;
    const order = orderId ? await orderRepository.findOrderById(orderId) : null;
    if (!order) return { rspCode: "01", message: "Không tìm thấy đơn hàng" };

    if (order.paymentStatus === "paid" && isVnpayGatewaySuccess(query)) {
      return { rspCode: "00", message: "Đơn đã được xác nhận" };
    }

    const result = await applyVerifiedVnpayResult(query);
    if (!result.orderId) return { rspCode: "01", message: result.message };
    if (result.message === "Số tiền không khớp") return { rspCode: "04", message: "Số tiền không khớp" };
    return { rspCode: "00", message: "Xác nhận thành công" };
  },

  applyVerifiedVnpayResult,
};
