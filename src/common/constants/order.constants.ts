/**
 * Phí vận chuyển khi đơn chưa đủ ngưỡng miễn phí.
 */
export const DEFAULT_SHIPPING_FEE = 30_000;

/** Tạm tính sản phẩm từ mức này thì miễn phí vận chuyển. */
export const FREE_SHIPPING_MIN_ORDER = 399_000;

export const calcShippingFee = (subTotal: number): number =>
  subTotal >= FREE_SHIPPING_MIN_ORDER ? 0 : DEFAULT_SHIPPING_FEE;

/** Số ngày kể từ giao thành công khách được gửi yêu cầu trả hàng. */
export const RETURN_REQUEST_WINDOW_DAYS = 7;

export const RETURN_REASON_CATEGORY = {
  WRONG_SIZE: "wrong_size",
  DEFECTIVE: "defective",
  WRONG_ITEM: "wrong_item",
  NOT_AS_DESCRIBED: "not_as_described",
  CHANGE_MIND: "change_mind",
} as const;

export type ReturnReasonCategory =
  (typeof RETURN_REASON_CATEGORY)[keyof typeof RETURN_REASON_CATEGORY];

export const RETURN_REASON_CATEGORY_VALUES = Object.values(
  RETURN_REASON_CATEGORY,
);
