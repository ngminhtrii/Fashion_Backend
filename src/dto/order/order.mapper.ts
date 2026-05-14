import type { PaymentMethod } from "@prisma/client";

type OrderLike = {
  status: string;
  shippingStatus?: string;
  paymentMethod?: PaymentMethod | string;
  paymentStatus?: string;
  paymentTransactionId?: string | null;
  paidAt?: Date | null;
};

export function paymentSummaryFromOrder(row: OrderLike) {
  const method = row.paymentMethod === "vnpay" ? "VNPAY" : "COD";
  return {
    method,
    paymentStatus: row.paymentStatus,
    transactionId: row.paymentTransactionId ?? undefined,
    paidAt: row.paidAt ?? undefined,
  };
}
