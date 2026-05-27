import type { PaymentMethod } from "../common/constants/domain-values";

type OrderLike = {
  status: string;
  shippingStatus?: string;
  paymentMethod?: PaymentMethod | string;
  paymentStatus?: string;
  paymentTransactionId?: string | null;
  paidAt?: Date | null;
};

/**
 * Tổng hợp thanh toán từ đơn hàng
 * @param row - Đơn hàng
 * @returns Tổng hợp thanh toán
 */
export function paymentSummaryFromOrder(row: OrderLike) {
  const method = row.paymentMethod === "vnpay" ? "VNPAY" : "COD";
  return {
    method,
    paymentStatus: row.paymentStatus,
    transactionId: row.paymentTransactionId ?? undefined,
    paidAt: row.paidAt ?? undefined,
  };
}
