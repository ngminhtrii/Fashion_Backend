import { Request, Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { AuthRequest } from "../middleware/auth.middleware";
import { isAdminRole } from "../common/constants/auth.constants";
import { readPathParam, firstQueryString } from "../common/utils/request";
import { couponService } from "../service/coupon.service";
import {
  couponCreateSchema,
  couponUpdateSchema,
  collectCouponSchema,
  validateCouponSchema,
} from "../dto/coupon/coupon.schemas";

const toNumberIfPresent = (value: unknown) => {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value;
};

const toBooleanIfPresent = (value: unknown) => {
  if (value === undefined || value === null || value === "") return undefined;
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return value;
};

const normalizeCouponBody = (body: Record<string, unknown>) => ({
  ...body,
  value: toNumberIfPresent(body.value),
  maxDiscount: toNumberIfPresent(body.maxDiscount),
  minOrderValue: toNumberIfPresent(body.minOrderValue),
  maxUses: toNumberIfPresent(body.maxUses),
  isPublic: toBooleanIfPresent(body.isPublic),
});

/**
 * Lấy danh sách coupon
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getCoupons = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const isAdmin = req.user ? isAdminRole(req.user.role) : false;
    const result = await couponService.getCoupons(isAdmin, { skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Lấy danh sách coupon công khai
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getPublicCoupons = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await couponService.getPublicCoupons(
      firstQueryString(req.query.type),
      { skip, limit },
    );
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Lấy coupon theo id
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getCouponById = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "coupon id");
    const result = await couponService.getCouponById(id);
    respondSuccess(res, result);
  },
);

/**
 * Tạo coupon
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const createCoupon = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = couponCreateSchema.parse(
      normalizeCouponBody(req.body as Record<string, unknown>),
    );
    const result = await couponService.createCoupon(body, req.file);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật coupon
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateCoupon = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "coupon id");
    const body = couponUpdateSchema.parse(
      normalizeCouponBody(req.body as Record<string, unknown>),
    );
    const result = await couponService.updateCoupon(id, body, req.file);
    respondSuccess(res, result);
  },
);

/**
 * Xóa coupon (lưu trữ)
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteCoupon = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "coupon id");
    const result = await couponService.deleteCoupon(id);
    respondSuccess(res, result);
  },
);

/**
 * Khôi phục coupon đã lưu trữ
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const restoreCoupon = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "coupon id");
    const result = await couponService.restoreCoupon(id);
    respondSuccess(res, result);
  },
);

/**
 * Thu thập coupon
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const collectCoupon = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { code } = collectCouponSchema.parse(req.body);
    const result = await couponService.collectCoupon(req.user!.id, code);
    respondSuccess(res, result);
  },
);

/**
 * Lấy danh sách coupon của người dùng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getMyCoupons = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await couponService.getMyCoupons(req.user!.id, {
      skip,
      limit,
    });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Xác thực coupon
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const validateCoupon = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { code, orderValue } = validateCouponSchema.parse(req.body);
    const result = await couponService.validateCoupon(code, orderValue);
    respondSuccess(res, result);
  },
);
