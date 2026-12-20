import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingStatus,
} from "../../common/constants/domain-values";
import { ORDER_STATUS } from "../../common/constants/order-status";
import { AppError } from "../../exceptions/app-error";

/**
 * Các trạng thái chuyển đổi của đơn hàng
 */
const ORDER_NEXT: Record<OrderStatus, OrderStatus[]> = {
  pending: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.CANCELLED],
  confirmed: [
    ORDER_STATUS.PREPARING,
    ORDER_STATUS.CANCELLED,
    ORDER_STATUS.REFUNDED,
  ],
  preparing: [
    ORDER_STATUS.AWAITING_SHIPPER,
    ORDER_STATUS.CANCELLED,
    ORDER_STATUS.REFUNDED,
  ],
  awaiting_shipper: [
    ORDER_STATUS.PREPARING,
    ORDER_STATUS.PICKED_UP,
    ORDER_STATUS.CANCELLED,
    ORDER_STATUS.REFUNDED,
  ],
  picked_up: [ORDER_STATUS.DELIVERING, ORDER_STATUS.DELIVERY_FAILED],
  delivering: [ORDER_STATUS.DELIVERED, ORDER_STATUS.DELIVERY_FAILED],
  delivered: [ORDER_STATUS.REFUNDED],
  delivery_failed: [
    ORDER_STATUS.AWAITING_RETRY,
    ORDER_STATUS.AWAITING_RETURN,
    ORDER_STATUS.AWAITING_SHIPPER,
  ],
  awaiting_retry: [
    ORDER_STATUS.AWAITING_SHIPPER,
    ORDER_STATUS.AWAITING_RETURN,
  ],
  awaiting_return: [ORDER_STATUS.REFUNDED, ORDER_STATUS.CANCELLED],
  cancelled: [],
  refunded: [],
};

/**
 * Các trạng thái chuyển đổi của phương thức thanh toán
 */
const PAYMENT_NEXT: Record<PaymentStatus, PaymentStatus[]> = {
  pending: ["paid", "failed"],
  unpaid: ["paid", "failed"],
  paid: ["refunded", "partial_refund"],
  failed: ["pending"],
  refunded: [],
  partial_refund: ["refunded"],
};

/**
 * Các trạng thái chuyển đổi của trạng thái vận chuyển
 */
const SHIPPING_NEXT: Record<ShippingStatus, ShippingStatus[]> = {
  pending: ["packing", "shipping"],
  packing: ["shipping", "pending", "delivery_failed"],
  shipping: ["delivered", "delivery_failed", "returned"],
  delivered: ["returned"],
  delivery_failed: ["packing", "shipping", "returned"],
  returned: [],
};

/**
 * Kiểm tra xem trạng thái đơn hàng có chuyển đổi hợp lệ không
 */
export function assertOrderStatusTransition(
  from: OrderStatus,
  to: OrderStatus,
): void {
  if (!ORDER_NEXT[from]?.includes(to)) {
    throw new AppError(
      `Chuyển trạng thái đơn không hợp lệ: ${from} → ${to}`,
      400,
    );
  }
}

/**
 * Kiểm tra xem trạng thái thanh toán có chuyển đổi hợp lệ không
 */
export function assertPaymentStatusTransition(
  from: PaymentStatus,
  to: PaymentStatus,
): void {
  if (from === to) return;
  if (!PAYMENT_NEXT[from]?.includes(to)) {
    throw new AppError(
      `Chuyển trạng thái thanh toán không hợp lệ: ${from} → ${to}`,
      400,
    );
  }
}

/**
 * Kiểm tra xem trạng thái vận chuyển có chuyển đổi hợp lệ không
 */
export function assertShippingStatusTransition(
  from: ShippingStatus,
  to: ShippingStatus,
): void {
  if (from === to) return;
  if (!SHIPPING_NEXT[from]?.includes(to)) {
    throw new AppError(
      `Chuyển trạng thái vận chuyển không hợp lệ: ${from} → ${to}`,
      400,
    );
  }
}

/**
 * Kiểm tra xem admin có thể xác nhận đơn hàng không
 */
export function assertCanAdminConfirmOrder(params: {
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
}): void {
  if (params.orderStatus !== ORDER_STATUS.PENDING) {
    throw new AppError("Chỉ xác nhận được đơn đang chờ xử lý", 400);
  }
  if (params.paymentMethod === "vnpay") {
    if (params.paymentStatus !== "paid") {
      throw new AppError(
        "Đơn VNPAY chỉ xác nhận sau khi cổng thanh toán báo đã thanh toán (chờ IPN/callback)",
        400,
      );
    }
  }
  if (
    params.paymentMethod === "cod" &&
    params.paymentStatus !== "unpaid" &&
    params.paymentStatus !== "pending"
  ) {
    throw new AppError("Trạng thái thanh toán COD không hợp lệ để xác nhận", 400);
  }
}

/**
 * Xử lý trạng thái thanh toán sau khi đơn hàng được giao thành công
 */
export function paymentStatusForDelivered(
  method: PaymentMethod,
  current: PaymentStatus,
): PaymentStatus {
  if (method === "cod") {
    if (current === "paid") return "paid";
    if (current !== "unpaid" && current !== "pending") {
      throw new AppError("Đơn COD phải chưa thanh toán khi giao hàng", 400);
    }
    return "paid";
  }
  if (current !== "paid") {
    throw new AppError("Đơn VNPAY phải đã thanh toán trước khi hoàn tất", 400);
  }
  return "paid";
}
