import type { OrderStatus, ShippingStatus } from "./domain-values";

/**
 * Key lưu database / API. Value là nhãn tiếng Việt.
 */
export const ORDER_STATUS = {
  PENDING: "pending",
  CONFIRMED: "confirmed",
  PREPARING: "preparing",
  AWAITING_SHIPPER: "awaiting_shipper",
  PICKED_UP: "picked_up",
  DELIVERING: "delivering",
  DELIVERED: "delivered",
  DELIVERY_FAILED: "delivery_failed",
  AWAITING_RETRY: "awaiting_retry",
  AWAITING_RETURN: "awaiting_return",
  CANCELLED: "cancelled",
  REFUNDED: "refunded",
} as const satisfies Record<string, OrderStatus>;

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Chờ xác nhận",
  confirmed: "Đã xác nhận",
  preparing: "Đang chuẩn bị hàng",
  awaiting_shipper: "Chờ shipper nhận đơn",
  picked_up: "Đã nhận hàng",
  delivering: "Đang giao hàng",
  delivered: "Giao thành công",
  delivery_failed: "Giao thất bại",
  awaiting_retry: "Chờ giao lại",
  awaiting_return: "Chờ hoàn hàng",
  cancelled: "Đã hủy",
  refunded: "Hoàn tiền",
};

export type OrderStatusActor = "system" | "admin" | "shipper";

export const ORDER_STATUS_ACTOR: Record<OrderStatus, OrderStatusActor> = {
  pending: "system",
  confirmed: "admin",
  preparing: "admin",
  awaiting_shipper: "admin",
  picked_up: "shipper",
  delivering: "shipper",
  delivered: "shipper",
  delivery_failed: "shipper",
  awaiting_retry: "admin",
  awaiting_return: "admin",
  cancelled: "admin",
  refunded: "admin",
};

export const ORDER_STATUS_VALUES = Object.values(ORDER_STATUS);

const LEGACY_ORDER_STATUS: Record<string, OrderStatus> = {
  processing: ORDER_STATUS.PREPARING,
  shipping: ORDER_STATUS.DELIVERING,
  completed: ORDER_STATUS.DELIVERED,
};

export function isOrderStatus(value: string): value is OrderStatus {
  return (ORDER_STATUS_VALUES as string[]).includes(value);
}

export function normalizeOrderStatus(value: string): OrderStatus | null {
  const mapped = LEGACY_ORDER_STATUS[value] ?? value;
  return isOrderStatus(mapped) ? mapped : null;
}

export function shippingStatusForOrder(status: OrderStatus): ShippingStatus {
  switch (status) {
    case ORDER_STATUS.PENDING:
    case ORDER_STATUS.CONFIRMED:
    case ORDER_STATUS.CANCELLED:
      return "pending";
    case ORDER_STATUS.PREPARING:
    case ORDER_STATUS.AWAITING_SHIPPER:
    case ORDER_STATUS.PICKED_UP:
    case ORDER_STATUS.AWAITING_RETRY:
      return "packing";
    case ORDER_STATUS.DELIVERING:
      return "shipping";
    case ORDER_STATUS.DELIVERED:
      return "delivered";
    case ORDER_STATUS.DELIVERY_FAILED:
      return "delivery_failed";
    case ORDER_STATUS.AWAITING_RETURN:
    case ORDER_STATUS.REFUNDED:
      return "returned";
    default:
      return "pending";
  }
}

export const ADMIN_ASSIGNABLE_STATUSES: OrderStatus[] = [
  ORDER_STATUS.PREPARING,
  ORDER_STATUS.DELIVERY_FAILED,
  ORDER_STATUS.AWAITING_RETRY,
];

export const SHIPPER_VISIBLE_STATUSES: OrderStatus[] = [
  ORDER_STATUS.AWAITING_SHIPPER,
  ORDER_STATUS.PICKED_UP,
  ORDER_STATUS.DELIVERING,
  ORDER_STATUS.DELIVERED,
  ORDER_STATUS.DELIVERY_FAILED,
  ORDER_STATUS.AWAITING_RETRY,
  ORDER_STATUS.AWAITING_RETURN,
];
