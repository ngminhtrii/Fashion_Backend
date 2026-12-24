import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import {
  activePublicCouponWhere,
  couponRepository,
} from "../repository/coupon.repository";
import type {
  CouponCreateInput,
  CouponUpdateInput,
} from "../dto/coupon/coupon.schemas";
import { applyCouponDiscount } from "../common/utils/coupon-discount.util";
import {
  deleteStoredUpload,
  finalizeStoredUpload,
} from "../common/utils/cloudinary-storage";
import {
  slugifyFilenameBase,
  UPLOAD_FOLDERS,
} from "../common/utils/file-storage";

export type ResolvedCoupon = {
  coupon: NonNullable<
    Awaited<ReturnType<typeof couponRepository.findActiveByCode>>
  >;
  discount: number;
};

const buildCouponUpdateInput = (
  data: CouponUpdateInput,
): Record<string, unknown> => {
  const patch: Record<string, unknown> = {};
  if (data.code !== undefined) patch.code = data.code;
  if (data.description !== undefined) patch.description = data.description;
  if (data.type !== undefined) patch.type = data.type;
  if (data.value !== undefined) patch.value = data.value;
  if (data.maxDiscount !== undefined) patch.maxDiscount = data.maxDiscount;
  if (data.minOrderValue !== undefined)
    patch.minOrderValue = data.minOrderValue;
  if (data.maxUses !== undefined) patch.maxUses = data.maxUses;
  if (data.isPublic !== undefined) patch.isPublic = data.isPublic;
  if (data.status !== undefined) patch.status = data.status;
  if (data.startDate !== undefined) patch.startDate = new Date(data.startDate);
  if (data.endDate !== undefined) patch.endDate = new Date(data.endDate);
  return patch;
};

export const couponService = {
  /**
   * Lấy danh sách coupon
   * @param isAdmin Kiểm tra quản trị viên
   * @param pagination Tham số phân trang
   * @returns Promise<{ data: CouponEntity[], total: number, message: string }>
   */
  async getCoupons(
    isAdmin: boolean,
    pagination: { skip: number; limit: number },
  ) {
    const where = isAdmin
      ? {}
      : { ...activePublicCouponWhere, currentlyValid: true };
    const [coupons, total] = await couponRepository.list(
      where,
      pagination.skip,
      pagination.limit,
    );
    return {
      data: coupons,
      total,
      message: SuccessMessages.LIST_RETRIEVED,
    };
  },

  /**
   * Lấy danh sách coupon công khai theo loại
   * @param type Loại coupon
   * @param pagination Tham số phân trang
   * @returns Promise<{ data: CouponEntity[], total: number, message: string }>
   */
  async getPublicCoupons(
    type: string | undefined,
    pagination: { skip: number; limit: number },
  ) {
    const typeFilter =
      type === "percent" || type === "fixed" ? type : undefined;
    const where = {
      ...activePublicCouponWhere,
      currentlyValid: true,
      ...(typeFilter ? { type: typeFilter as "percent" | "fixed" } : {}),
    };
    const [coupons, total] = await couponRepository.list(
      where,
      pagination.skip,
      pagination.limit,
    );
    return {
      data: coupons,
      total,
      message: SuccessMessages.LIST_RETRIEVED,
    };
  },

  /**
   * Lấy coupon theo ID
   * @param id ID coupon
   * @returns Promise<{ data: CouponEntity, message: string }>
   */
  async getCouponById(id: string) {
    const coupon = await couponRepository.findById(id);
    if (!coupon) throw new AppError(ErrorMessages.COUPON_NOT_FOUND, 404);
    return { data: coupon, message: SuccessMessages.COUPON_RETRIEVED };
  },

  /**
   * Tạo coupon
   * @param input Dữ liệu coupon
   * @returns Promise<{ data: CouponEntity, message: string, statusCode: number }>
   */
  async createCoupon(
    input: CouponCreateInput,
    imageFile?: Express.Multer.File,
  ) {
    const existing = await couponRepository.findByCode(input.code);
    if (existing) throw new AppError(ErrorMessages.COUPON_CODE_EXISTS, 409);

    let imageUrl: string | null = null;
    let imagePublicId: string | null = null;
    if (imageFile) {
      const uploaded = await finalizeStoredUpload(
        imageFile,
        UPLOAD_FOLDERS.coupons,
        `coupon-${slugifyFilenameBase(input.code, "coupon")}`,
      );
      imageUrl = uploaded.path;
      imagePublicId = uploaded.filename;
    }

    try {
      const coupon = await couponRepository.create({
        code: input.code,
        description: input.description,
        type: input.type,
        value: input.value,
        maxDiscount: input.maxDiscount,
        minOrderValue: input.minOrderValue,
        startDate: new Date(input.startDate),
        endDate: new Date(input.endDate),
        maxUses: input.maxUses,
        isPublic: input.isPublic,
        status: "active",
        imageUrl,
        imagePublicId,
      });

      return {
        data: coupon,
        message: SuccessMessages.COUPON_CREATED,
        statusCode: 201,
      };
    } catch (error) {
      try {
        await deleteStoredUpload(imagePublicId);
      } catch (cleanupError) {
        console.error(
          "Could not remove the coupon image after creation failure:",
          cleanupError,
        );
      }
      throw error;
    }
  },

  /**
   * Cập nhật coupon
   * @param id ID coupon
   * @param input Dữ liệu coupon
   * @returns Promise<{ data: CouponEntity, message: string }>
   */
  async updateCoupon(
    id: string,
    input: CouponUpdateInput,
    imageFile?: Express.Multer.File,
  ) {
    const existing = await couponRepository.findById(id);
    if (!existing) throw new AppError(ErrorMessages.COUPON_NOT_FOUND, 404);

    const patch = buildCouponUpdateInput(input);
    let uploadedPublicId: string | null = null;
    if (imageFile) {
      const uploaded = await finalizeStoredUpload(
        imageFile,
        UPLOAD_FOLDERS.coupons,
        `coupon-${slugifyFilenameBase(existing.code, "coupon")}`,
      );
      patch.imageUrl = uploaded.path;
      patch.imagePublicId = uploaded.filename;
      uploadedPublicId = uploaded.filename;
    }

    const coupon = await couponRepository
      .update(
        id,
        patch as Parameters<typeof couponRepository.update>[1],
      )
      .catch(async (error) => {
        try {
          await deleteStoredUpload(uploadedPublicId);
        } catch (cleanupError) {
          console.error(
            "Could not remove the new coupon image after update failure:",
            cleanupError,
          );
        }
        throw error;
      });

    if (uploadedPublicId && existing.imagePublicId) {
      try {
        await deleteStoredUpload(existing.imagePublicId);
      } catch (error) {
        console.error("Could not remove the replaced coupon image:", error);
      }
    }
    return { data: coupon, message: SuccessMessages.COUPON_UPDATED };
  },

  /**
   * Xóa coupon
   * @param id ID coupon
   * @returns Promise<{ data: null, message: string }>
   */
  async deleteCoupon(id: string) {
    const existing = await couponRepository.findById(id);
    if (!existing) throw new AppError(ErrorMessages.COUPON_NOT_FOUND, 404);

    await couponRepository.update(id, { status: "archived" });
    return { data: null, message: SuccessMessages.COUPON_ARCHIVED };
  },

  /**
   * Khôi phục coupon đã lưu trữ
   * @param id ID coupon
   * @returns Promise<{ data: CouponEntity, message: string }>
   */
  async restoreCoupon(id: string) {
    const existing = await couponRepository.findById(id);
    if (!existing) throw new AppError(ErrorMessages.COUPON_NOT_FOUND, 404);
    if (existing.status !== "archived") {
      throw new AppError(ErrorMessages.COUPON_NOT_ARCHIVED, 400);
    }

    const coupon = await couponRepository.update(id, { status: "active" });
    return { data: coupon, message: SuccessMessages.COUPON_RESTORED };
  },

  /**
   * Thu thập coupon
   * @param userId ID người dùng
   * @param code Mã coupon
   * @returns Promise<{ data: UserCouponEntity, message: string, statusCode: number }>
   */
  async collectCoupon(userId: string, code: string) {
    const coupon = await couponRepository.findCollectibleByCode(code);
    if (!coupon) throw new AppError(ErrorMessages.COUPON_UNAVAILABLE, 404);

    const existing = await couponRepository.findUserCoupon(userId, coupon.id);
    if (existing) throw new AppError(ErrorMessages.COUPON_ALREADY_COLLECTED, 409);

    const userCoupon = await couponRepository.createUserCoupon(
      userId,
      coupon.id,
    );
    return {
      data: userCoupon,
      message: SuccessMessages.COUPON_COLLECTED,
      statusCode: 201,
    };
  },

  /**
   * Lấy danh sách coupon của người dùng
   * @param userId ID người dùng
   * @param pagination Tham số phân trang
   * @returns Promise<{ data: UserCouponEntity[], total: number, message: string }>
   */
  async getMyCoupons(
    userId: string,
    pagination: { skip: number; limit: number },
  ) {
    const [userCoupons, total] = await couponRepository.listUserCoupons(
      userId,
      pagination.skip,
      pagination.limit,
    );
    return {
      data: userCoupons,
      total,
      message: SuccessMessages.LIST_RETRIEVED,
    };
  },

  /**
   * Xác thực coupon
   * @param code Mã coupon
   * @param orderValue Giá trị đơn hàng
   * @returns Promise<{ data: { coupon: CouponEntity, discount: number }, message: string }>
   */
  async validateCoupon(code: string, orderValue: number) {
    const coupon = await couponRepository.findActiveByCode(code);
    if (!coupon) throw new AppError(ErrorMessages.COUPON_INVALID, 400);

    if (Number(coupon.minOrderValue) > orderValue) {
      throw new AppError(
        `Đơn hàng tối thiểu ${coupon.minOrderValue} VND để dùng mã này`,
        400,
      );
    }

    if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
      throw new AppError(ErrorMessages.COUPON_USAGE_LIMIT, 400);
    }

    const discount = applyCouponDiscount(orderValue, coupon);
    return {
      data: { coupon, discount },
      message: SuccessMessages.COUPON_VALID,
    };
  },

  /**
   * Kiểm tra coupon hợp lệ và tính số tiền giảm cho đơn hàng (dùng chung preview + tạo đơn).
   * @param userId ID người dùng
   * @param couponCode Mã coupon
   * @param subTotal Giá trị đơn hàng
   * @returns Promise<ResolvedCoupon>
   */
  async resolveForCheckout(
    userId: string,
    couponCode: string,
    subTotal: number,
  ): Promise<ResolvedCoupon> {
    const coupon = await couponRepository.findActiveByCode(couponCode);
    if (!coupon) {
      throw new AppError(ErrorMessages.COUPON_INVALID, 400);
    }

    if (Number(coupon.minOrderValue) > subTotal) {
      throw new AppError(
        `Đơn hàng tối thiểu ${coupon.minOrderValue} VND để dùng mã này`,
        400,
      );
    }

    if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
      throw new AppError(ErrorMessages.COUPON_USAGE_LIMIT, 400);
    }

    const userCoupon = await couponRepository.findUserCoupon(userId, coupon.id);
    if (userCoupon?.isUsed) {
      throw new AppError(ErrorMessages.COUPON_ALREADY_USED, 400);
    }

    const discount = applyCouponDiscount(subTotal, coupon);
    return { coupon, discount };
  },
};
