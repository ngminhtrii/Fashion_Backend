import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingStatus,
} from "@prisma/client";
import { AppError } from "../../exceptions/app-error";

/**
 * Central rules for ecommerce state — prevents illegal jumps (e.g. PAID -> UNPAID).
 * Order / payment / shipping are independent dimensions; transitions are validated per field.
 */

const ORDER_NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "shipping", "cancelled", "refunded"],
  processing: ["shipping", "cancelled", "refunded"],
  shipping: ["completed", "cancelled", "refunded"],
  completed: ["refunded"],
  cancelled: [],
  refunded: [],
};

const PAYMENT_NEXT: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ["paid", "failed"],
  unpaid: ["paid", "failed"],
  paid: ["refunded", "partial_refund"],
  failed: ["pending"],
  refunded: [],
  partial_refund: ["refunded"],
};

const SHIPPING_NEXT: Record<ShippingStatus, ShippingStatus[]> = {
  pending: ["packing", "shipping"],
  packing: ["shipping", "pending"],
  shipping: ["delivered", "delivery_failed", "returned"],
  delivered: ["returned"],
  delivery_failed: [],
  returned: [],
};

export function assertOrderStatusTransition(
  from: OrderStatus,
  to: OrderStatus,
): void {
  if (!ORDER_NEXT[from]?.includes(to)) {
    throw new AppError(
      `Invalid order status transition: ${from} -> ${to}`,
      400,
    );
  }
}

export function assertPaymentStatusTransition(
  from: PaymentStatus,
  to: PaymentStatus,
): void {
  if (from === to) return;
  if (!PAYMENT_NEXT[from]?.includes(to)) {
    throw new AppError(
      `Invalid payment status transition: ${from} -> ${to}`,
      400,
    );
  }
}

export function assertShippingStatusTransition(
  from: ShippingStatus,
  to: ShippingStatus,
): void {
  if (!SHIPPING_NEXT[from]?.includes(to)) {
    throw new AppError(
      `Invalid shipping status transition: ${from} -> ${to}`,
      400,
    );
  }
}

/** Admin may confirm when COD (unpaid ok) or VNPAY already settled as paid (IPN). */
export function assertCanAdminConfirmOrder(params: {
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
}): void {
  if (params.orderStatus !== "pending") {
    throw new AppError("Only pending orders can be confirmed by shop", 400);
  }
  if (params.paymentMethod === "vnpay") {
    if (params.paymentStatus !== "paid") {
      throw new AppError(
        "VNPAY orders can be confirmed only after gateway reports paid (wait for IPN/callback)",
        400,
      );
    }
  }
  if (
    params.paymentMethod === "cod" &&
    params.paymentStatus !== "unpaid" &&
    params.paymentStatus !== "pending"
  ) {
    throw new AppError("Invalid payment state for COD confirmation", 400);
  }
}

/** After successful delivery: mark payment collected (COD) or keep paid (VNPAY). */
export function paymentStatusForDelivered(
  method: PaymentMethod,
  current: PaymentStatus,
): PaymentStatus {
  if (method === "cod") {
    if (current === "paid") return "paid";
    if (current !== "unpaid" && current !== "pending") {
      throw new AppError("COD order must be unpaid at delivery", 400);
    }
    return "paid";
  }
  if (current !== "paid") {
    throw new AppError("VNPAY order must be paid before completion", 400);
  }
  return "paid";
}
