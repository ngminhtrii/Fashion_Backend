import type { PaymentMethod } from "@prisma/client";

type OrderLike = {
  status: string;
  shippingStatus?: string;
  paymentMethod?: PaymentMethod | string;
  paymentStatus?: string;
  paymentTransactionId?: string | null;
  paidAt?: Date | null;
};

/** Explicit lifecycle fields for clients (backward compatible with legacy `status`). */
export function attachOrderApiAliases<T extends OrderLike>(row: T): T & { orderStatus: string } {
  return {
    ...row,
    orderStatus: row.status,
  };
}

export function paymentSummaryFromOrder(row: OrderLike) {
  const method = row.paymentMethod === "vnpay" ? "VNPAY" : "COD";
  return {
    method,
    paymentStatus: row.paymentStatus,
    transactionId: row.paymentTransactionId ?? undefined,
    paidAt: row.paidAt ?? undefined,
  };
}
