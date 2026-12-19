import type { PoolClient } from "pg";
import { selectOne, selectList } from "../config/sql-mapper";
import type { CouponEntity, UserCouponEntity } from "../types/entities";

export type UserCouponWithCoupon = UserCouponEntity & {
  couponCode: string;
  couponDescription: string;
  couponType: string;
  couponValue: number;
  couponMaxDiscount: number | null;
  couponMinOrderValue: number;
  couponStartDate: Date;
  couponEndDate: Date;
  couponMaxUses: number | null;
  couponCurrentUses: number;
  couponStatus: string;
  couponIsPublic: boolean;
  couponImageUrl: string | null;
};

export const activePublicCouponWhere = {
  status: "active",
  isPublic: true,
} as const;

export const couponRepository = {
  async list(
    filters: {
      status?: string;
      isPublic?: boolean;
      currentlyValid?: boolean;
      type?: string;
    },
    skip: number,
    limit: number,
  ): Promise<[CouponEntity[], number]> {
    const param = {
      status: filters.status ?? null,
      isPublic: filters.isPublic ?? null,
      currentlyValid: filters.currentlyValid ?? null,
      type: filters.type ?? null,
      limit,
      offset: skip,
    };
    const [data, countRow] = await Promise.all([
      selectList<CouponEntity>("CouponMapper", "list", param),
      selectOne<{ count: string }>("CouponMapper", "count", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  findById(id: string) {
    return selectOne<CouponEntity>("CouponMapper", "findById", { id });
  },

  findByCode(code: string) {
    return selectOne<CouponEntity>("CouponMapper", "findByCode", { code });
  },

  findCollectibleByCode(code: string) {
    return selectOne<CouponEntity>("CouponMapper", "findCollectibleByCode", { code });
  },

  findActiveByCode(code: string) {
    return selectOne<CouponEntity>("CouponMapper", "findActiveByCode", { code });
  },

  create(data: {
    code: string;
    description: string;
    type: string;
    value: number;
    maxDiscount?: number | null;
    minOrderValue: number;
    startDate: Date;
    endDate: Date;
    maxUses?: number | null;
    status: string;
    isPublic: boolean;
    imageUrl?: string | null;
    imagePublicId?: string | null;
  }) {
    return selectOne<CouponEntity>("CouponMapper", "create", {
      code: data.code,
      description: data.description,
      type: data.type,
      value: data.value,
      maxDiscount: data.maxDiscount ?? null,
      minOrderValue: data.minOrderValue,
      startDate: data.startDate,
      endDate: data.endDate,
      maxUses: data.maxUses ?? null,
      status: data.status,
      isPublic: data.isPublic,
      imageUrl: data.imageUrl ?? null,
      imagePublicId: data.imagePublicId ?? null,
    });
  },

  update(id: string, data: {
    description?: string;
    type?: string;
    value?: number;
    maxDiscount?: number | null;
    minOrderValue?: number;
    startDate?: Date;
    endDate?: Date;
    maxUses?: number | null;
    status?: string;
    isPublic?: boolean;
    code?: string;
    imageUrl?: string | null;
    imagePublicId?: string | null;
  }) {
    return selectOne<CouponEntity>("CouponMapper", "update", {
      id,
      description: data.description ?? null,
      type: data.type ?? null,
      value: data.value ?? null,
      maxDiscount: data.maxDiscount ?? null,
      minOrderValue: data.minOrderValue ?? null,
      startDate: data.startDate ?? null,
      endDate: data.endDate ?? null,
      maxUses: data.maxUses ?? null,
      status: data.status ?? null,
      isPublic: data.isPublic ?? null,
      code: data.code ?? null,
      imageUrl: data.imageUrl ?? null,
      imagePublicId: data.imagePublicId ?? null,
    });
  },

  findUserCoupon(userId: string, couponId: string) {
    return selectOne<UserCouponEntity>("CouponMapper", "findUserCoupon", { userId, couponId });
  },

  findUserCouponTx(client: PoolClient, userId: string, couponId: string) {
    return selectOne<UserCouponEntity>("CouponMapper", "findUserCoupon", { userId, couponId }, client);
  },

  async createUserCoupon(userId: string, couponId: string) {
    const userCoupon = await selectOne<UserCouponEntity>("CouponMapper", "createUserCoupon", { userId, couponId });
    if (!userCoupon) throw new Error("Failed to create user coupon");
    const coupon = await selectOne<CouponEntity>("CouponMapper", "findById", { id: couponId });
    return { ...userCoupon, coupon };
  },

  async listUserCoupons(userId: string, skip: number, limit: number): Promise<[UserCouponWithCoupon[], number]> {
    const [data, countRow] = await Promise.all([
      selectList<UserCouponWithCoupon>("CouponMapper", "listUserCoupons", { userId, limit, offset: skip }),
      selectOne<{ count: string }>("CouponMapper", "countUserCoupons", { userId }),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },
};
