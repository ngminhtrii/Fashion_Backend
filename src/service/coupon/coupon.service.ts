import { AppError } from "../../exceptions/app-error";
import { orderRepository } from "../../repository/order.repository";
import { applyCouponDiscount } from "../order/order-coupon.util";

export type ResolvedCoupon = {
  coupon: NonNullable<
    Awaited<ReturnType<typeof orderRepository.findActiveCouponByCode>>
  >;
  discount: number;
};

export const couponService = {
  /**
   * Kiểm tra coupon hợp lệ và tính số tiền giảm cho đơn hàng (dùng chung preview + tạo đơn).
   * @param userId - id người dùng
   * @param couponCode - mã coupon
   * @param subTotal - tạm tính đơn hàng (VND)
   * @return coupon và số tiền giảm
   */
  async resolveForCheckout(
    userId: string,
    couponCode: string,
    subTotal: number,
  ): Promise<ResolvedCoupon> {
    const coupon = await orderRepository.findActiveCouponByCode(
      couponCode,
      new Date(),
    );
    if (!coupon) {
      throw new AppError("Mã giảm giá không hợp lệ hoặc đã hết hạn", 400);
    }

    if (Number(coupon.minOrderValue) > subTotal) {
      throw new AppError(
        `Đơn hàng tối thiểu ${coupon.minOrderValue} VND để dùng mã này`,
        400,
      );
    }

    if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
      throw new AppError("Mã giảm giá đã hết lượt sử dụng", 400);
    }

    const userCoupon = await orderRepository.findUserCoupon(userId, coupon.id);
    if (userCoupon?.isUsed) {
      throw new AppError("Bạn đã sử dụng mã giảm giá này rồi", 400);
    }

    const discount = applyCouponDiscount(subTotal, coupon);
    return { coupon, discount };
  },
};
