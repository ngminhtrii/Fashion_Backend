import type { Decimal } from "@prisma/client/runtime/library";

export const applyCouponDiscount = (
  subTotal: number,
  coupon: { type: string; value: Decimal; maxDiscount: Decimal | null },
): number => {
  let discount = 0;
  if (coupon.type === "percent") {
    discount = (subTotal * Number(coupon.value)) / 100;
    if (coupon.maxDiscount)
      discount = Math.min(discount, Number(coupon.maxDiscount));
  } else {
    discount = Number(coupon.value);
  }
  return Math.min(discount, subTotal);
};
