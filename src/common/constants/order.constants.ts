/**
 * Phí vận chuyển khi đơn chưa đủ ngưỡng miễn phí.
 */
export const DEFAULT_SHIPPING_FEE = 30_000;

/** Tạm tính sản phẩm từ mức này thì miễn phí vận chuyển. */
export const FREE_SHIPPING_MIN_ORDER = 399_000;

export const calcShippingFee = (subTotal: number): number =>
  subTotal >= FREE_SHIPPING_MIN_ORDER ? 0 : DEFAULT_SHIPPING_FEE;
