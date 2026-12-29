/** Mã timeline lưu trong `order_status_history.status` (không đổi trạng thái đơn chính). */
export const ORDER_HISTORY_STATUS = {
  RETURN_REQUESTED: "return_requested",
  RETURN_APPROVED: "return_approved",
  RETURN_REJECTED: "return_rejected",
  RETURN_TRACKING: "return_tracking",
  CANCEL_REQUESTED: "cancel_requested",
  CANCEL_REJECTED: "cancel_rejected",
} as const;

export type OrderHistoryStatus =
  (typeof ORDER_HISTORY_STATUS)[keyof typeof ORDER_HISTORY_STATUS];