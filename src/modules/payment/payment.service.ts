import type {
  OrderStatus,
  PaymentStatus,
  Prisma,
} from "@prisma/client";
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
  if (
    order.paymentStatus === "failed" &&
    !isGatewaySuccess &&
    order.status === "cancelled"
  ) {
    return { orderId, isSuccess: false, message: "Giao dịch đã được ghi nhận" };
  }

  await orderRepository.runTransaction(async (tx) => {
    const fresh = await tx.order.findUnique({ where: { id: orderId } });
    if (!fresh) return;
    if (isGatewaySuccess && fresh.paymentStatus === "paid") return;
    if (!isGatewaySuccess && fresh.paymentStatus === "failed") return;

    let pendingTx = txnRef
      ? await tx.paymentTransaction.findFirst({
          where: { gatewayTxnRef: txnRef, orderId },
        })
      : null;

    if (!pendingTx) {
      pendingTx = await tx.paymentTransaction.findFirst({
        where: { orderId, gateway: "vnpay", status: "pending" },
        orderBy: { createdAt: "desc" },
      });
    }

    const txStatus = isGatewaySuccess ? "succeeded" : "failed";
    const payStatus: PaymentStatus = isGatewaySuccess ? "paid" : "failed";
    const ordStatus: OrderStatus = isGatewaySuccess ? "confirmed" : "cancelled";

    if (pendingTx) {
      await tx.paymentTransaction.update({
        where: { id: pendingTx.id },
        data: {
          status: txStatus,
          transactionNo,
          responseCode: responseCode ?? null,
          rawResponse: query as unknown as Prisma.InputJsonValue,
        },
      });
    } else {
      await tx.paymentTransaction.create({
        data: {
          orderId,
          gateway: "vnpay",
          gatewayTxnRef: txnRef ?? null,
          amount: fresh.totalAfterDiscountAndShipping,
          status: txStatus,
          transactionNo,
          responseCode: responseCode ?? null,
          rawResponse: query as unknown as Prisma.InputJsonValue,
        },
      });
    }

    if (isGatewaySuccess) {
      assertPaymentStatusTransition(fresh.paymentStatus, "paid");
      assertOrderStatusTransition(fresh.status, "confirmed");
      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: "paid",
          status: "confirmed",
          paymentTransactionId: transactionNo,
          paidAt: new Date(),
          confirmedAt: fresh.confirmedAt ?? new Date(),
        },
      });
    } else {
      assertPaymentStatusTransition(fresh.paymentStatus, "failed");
      assertOrderStatusTransition(fresh.status, "cancelled");
      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: "failed",
          status: "cancelled",
          paymentTransactionId: transactionNo,
          cancelledAt: new Date(),
        },
      });
    }

    await tx.orderPaymentHistory.create({
      data: {
        orderId,
        status: payStatus,
        transactionId: transactionNo,
        amount,
        method: "vnpay",
        responseData: query as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        status: ordStatus,
        note: isGatewaySuccess
          ? "VNPAY payment succeeded"
          : `VNPAY failed: ${responseCode}`,
      },
    });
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
    case "paid":
      return "PAID";
    case "failed":
      return "FAILED";
    case "pending":
      return "PENDING";
    case "unpaid":
      return "UNPAID";
    default:
      return status.toUpperCase();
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
    tx: Prisma.TransactionClient,
    orderId: string,
    amount: number | Prisma.Decimal,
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

  async verifyVnpayQuery(
    query: Record<string, string>,
  ): Promise<VnpayVerifyResult> {
    const validSignature = verifyVnpaySecureHash(query);
    if (!validSignature) {
      return {
        success: false,
        validSignature: false,
        paymentStatus: "INVALID",
        message: "Chữ ký thanh toán không hợp lệ",
        gatewaySuccess: false,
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
        success: false,
        validSignature: true,
        paymentStatus: "INVALID",
        message: "Mã tham chiếu giao dịch không hợp lệ",
        gatewaySuccess,
      };
    }

    let order = await orderRepository.findOrderById(orderId);
    if (!order) {
      return {
        success: false,
        validSignature: true,
        paymentStatus: "NOT_FOUND",
        orderId,
        message: "Không tìm thấy đơn hàng",
        gatewaySuccess,
      };
    }

    const unsettled =
      order.paymentStatus === "pending" || order.paymentStatus === "unpaid";
    if (unsettled) {
      await applyVerifiedVnpayResult(query);
      order =
        (await orderRepository.findOrderById(orderId)) ?? order;
    }

    const dbStatus = mapPaymentStatusLabel(order.paymentStatus);
    const amount = amountCents / 100;

    if (gatewaySuccess && order.paymentStatus === "paid") {
      return {
        success: true,
        validSignature: true,
        paymentStatus: "PAID",
        orderId,
        orderCode: order.code,
        transactionId: transactionId ?? order.paymentTransactionId ?? undefined,
        amount,
        message: "Thanh toán đã xác nhận",
        gatewaySuccess: true,
      };
    }

    if (gatewaySuccess && order.paymentStatus === "pending") {
      return {
        success: true,
        validSignature: true,
        paymentStatus: "PENDING",
        orderId,
        orderCode: order.code,
        transactionId,
        amount,
        message: "Đã nhận thanh toán, chờ xác nhận",
        gatewaySuccess: true,
      };
    }

    if (!gatewaySuccess) {
      return {
        success: false,
        validSignature: true,
        paymentStatus: order.paymentStatus === "paid" ? "PAID" : "FAILED",
        orderId,
        orderCode: order.code,
        transactionId,
        amount,
        message: `Thanh toán thất bại (mã: ${responseCode ?? "không xác định"})`,
        gatewaySuccess: false,
      };
    }

    return {
      success: gatewaySuccess,
      validSignature: true,
      paymentStatus: dbStatus,
      orderId,
      orderCode: order.code,
      transactionId,
      amount,
      message: "Đã xác minh thanh toán",
      gatewaySuccess,
    };
  },

  async handleVnpayIpn(query: Record<string, string>): Promise<VnpayIpnResult> {
    if (!verifyVnpaySecureHash(query)) {
      return { rspCode: "97", message: "Invalid signature" };
    }

    const txnRef = query.vnp_TxnRef;
    const orderId = txnRef ? parseOrderIdFromTxnRef(txnRef) : null;
    const order = orderId ? await orderRepository.findOrderById(orderId) : null;
    if (!order) return { rspCode: "01", message: "Order not found" };

    if (
      order.paymentStatus === "paid" &&
      isVnpayGatewaySuccess(query)
    ) {
      return { rspCode: "00", message: "Order already confirmed" };
    }

    if (process.env.NODE_ENV !== "production") {
      console.log("[VNPAY_IPN]", {
        txnRef: query.vnp_TxnRef,
        responseCode: query.vnp_ResponseCode,
        transactionStatus: query.vnp_TransactionStatus,
      });
    }

    const result = await applyVerifiedVnpayResult(query);
    if (!result.orderId) {
      return { rspCode: "01", message: result.message };
    }
    if (result.message === "Amount mismatch") {
      return { rspCode: "04", message: "Invalid amount" };
    }

    return { rspCode: "00", message: "Confirm Success" };
  },

  applyVerifiedVnpayResult,
};
