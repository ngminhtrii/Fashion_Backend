import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

/**
 * Điều kiện coupon công khai và hoạt động
 * @param now - Thời gian hiện tại
 * @returns Điều kiện coupon công khai và hoạt động
 */
export const activePublicCouponWhere = (
  now = new Date(),
): Prisma.CouponWhereInput => ({
  status: "active",
  isPublic: true,
  startDate: { lte: now },
  endDate: { gte: now },
});

export const couponRepository = {
  /**
   * Lấy danh sách coupon
   * @param where - Điều kiện
   * @param skip - Số lượng bỏ qua
   * @param limit - Số lượng lấy
   * @returns Danh sách coupon
   */
  list(where: Prisma.CouponWhereInput, skip: number, limit: number) {
    return Promise.all([
      prisma.coupon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.coupon.count({ where }),
    ]);
  },

  /**
   * Tìm coupon theo ID
   * @param id - ID coupon
   * @returns Coupon theo ID
   */
  findById(id: string) {
    return prisma.coupon.findUnique({ where: { id } });
  },

  /**
   * Tìm coupon theo mã
   * @param code - Mã coupon
   * @returns Coupon theo mã
   */
  findByCode(code: string) {
    return prisma.coupon.findUnique({ where: { code } });
  },

  /**
   * Tìm coupon có thể thu thập theo mã
   * @param code - Mã coupon
   * @param now - Thời gian hiện tại
   * @returns Coupon có thể thu thập theo mã
   */
  findCollectibleByCode(code: string, now = new Date()) {
    return prisma.coupon.findFirst({
      where: {
        code: code.toUpperCase(),
        ...activePublicCouponWhere(now),
      },
    });
  },

  /**
   * Tìm coupon hoạt động theo mã
   * @param code - Mã coupon
   * @param now - Thời gian hiện tại
   * @returns Coupon hoạt động theo mã
   */
  findActiveByCode(code: string, now = new Date()) {
    return prisma.coupon.findFirst({
      where: {
        code: code.toUpperCase(),
        status: "active",
        startDate: { lte: now },
        endDate: { gte: now },
      },
    });
  },

  /**
   * Tạo coupon
   * @param data - Dữ liệu coupon
   * @returns Coupon đã tạo
   */
  create(data: Prisma.CouponCreateInput) {
    return prisma.coupon.create({ data });
  },

  /**
   * Cập nhật coupon
   * @param id - ID coupon
   * @param data - Dữ liệu coupon
   * @returns Coupon đã cập nhật
   */
  update(id: string, data: Prisma.CouponUpdateInput) {
    return prisma.coupon.update({ where: { id }, data });
  },

  /**
   * Tìm coupon của người dùng
   * @param userId - ID người dùng
   * @param couponId - ID coupon
   * @returns User coupon đã tìm thấy
   */
  findUserCoupon(userId: string, couponId: string) {
    return prisma.userCoupon.findUnique({
      where: { userId_couponId: { userId, couponId } },
    });
  },

  /**
   * Tìm coupon của người dùng trong transaction
   * @param tx Transaction
   * @param userId - ID người dùng
   * @param couponId - ID coupon
   * @returns User coupon đã tìm thấy trong transaction
   */
  findUserCouponTx(
    tx: Prisma.TransactionClient,
    userId: string,
    couponId: string,
  ) {
    return tx.userCoupon.findUnique({
      where: { userId_couponId: { userId, couponId } },
    });
  },

  /**
   * Tạo coupon của người dùng
   * @param userId - ID người dùng
   * @param couponId - ID coupon
   * @returns User coupon đã tạo
   */
  createUserCoupon(userId: string, couponId: string) {
    return prisma.userCoupon.create({
      data: { userId, couponId },
      include: { coupon: true },
    });
  },

  /**
   * Lấy danh sách coupon của người dùng
   * @param userId - ID người dùng
   * @param skip - Số lượng bỏ qua
   * @param limit - Số lượng lấy
   * @returns Danh sách user coupon
   */
  listUserCoupons(userId: string, skip: number, limit: number) {
    return Promise.all([
      prisma.userCoupon.findMany({
        where: { userId },
        skip,
        take: limit,
        include: { coupon: true },
        orderBy: { collectedAt: "desc" },
      }),
      prisma.userCoupon.count({ where: { userId } }),
    ]);
  },
};
