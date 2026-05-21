import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import prisma from "../config/database";
import { readPathParam } from "../common/utils/request";
import {
  successResponse,
  errorResponse,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { AuthRequest } from "../middleware/auth.middleware";
import { isAdminRole } from "../common/constants/auth.constants";
import { ErrorVi } from "../common/constants/error-messages.vi";
import { SuccessVi } from "../common/constants/success-messages.vi";

/**
 * Lấy danh sách coupon
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const getCoupons = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const isAdmin = req.user ? isAdminRole(req.user.role) : false;

    const where = isAdmin
      ? {}
      : {
          status: "active" as const,
          isPublic: true,
          startDate: { lte: new Date() },
          endDate: { gte: new Date() },
        };

    const [coupons, total] = await Promise.all([
      prisma.coupon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.coupon.count({ where }),
    ]);

    paginatedResponse(
      res,
      coupons,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách coupon công khai
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const getPublicCoupons = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const typeParam = req.query.type as string | undefined;
    const typeFilter =
      typeParam === "percent" || typeParam === "fixed" ? typeParam : undefined;

    const where = {
      status: "active" as const,
      isPublic: true,
      startDate: { lte: new Date() },
      endDate: { gte: new Date() },
      ...(typeFilter ? { type: typeFilter as "percent" | "fixed" } : {}),
    };

    const [coupons, total] = await Promise.all([
      prisma.coupon.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.coupon.count({ where }),
    ]);

    paginatedResponse(
      res,
      coupons,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy coupon theo id
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const getCouponById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const coupon = await prisma.coupon.findUnique({
      where: { id: readPathParam(req.params.id, "coupon id") },
    });
    if (!coupon) {
      errorResponse(res, ErrorVi.COUPON_NOT_FOUND, 404);
      return;
    }
    successResponse(res, coupon, "Coupon retrieved");
  } catch (err) {
    next(err);
  }
};

const dateLike = z
  .string()
  .min(1)
  .refine((s) => !Number.isNaN(new Date(s).getTime()), "Invalid date");

/**
 * Các trường của coupon
 * @returns CouponFields
 */
const couponFields = {
  code: z.string().min(3).max(50).toUpperCase(),
  description: z.string().min(5),
  type: z.enum(["percent", "fixed"]),
  value: z.number().positive(),
  maxDiscount: z.number().nonnegative().optional(),
  minOrderValue: z.number().min(0),
  startDate: dateLike,
  endDate: dateLike,
  maxUses: z.number().int().positive().optional(),
  isPublic: z.boolean().optional().default(true),
};

/**
 * Schema tạo coupon
 * @returns CouponCreateSchema
 */
const couponCreateSchema = z.object(couponFields);

/**
 * Schema cập nhật coupon
 * @returns CouponUpdateSchema
 */
const couponUpdateSchema = couponCreateSchema.partial().extend({
  status: z.enum(["active", "inactive", "expired", "archived"]).optional(),
});

/**
 * Tạo coupon
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const createCoupon = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const data = couponCreateSchema.parse(req.body);

    const existing = await prisma.coupon.findUnique({
      where: { code: data.code },
    });
    if (existing) {
      errorResponse(res, ErrorVi.COUPON_CODE_EXISTS, 409);
      return;
    }

    const coupon = await prisma.coupon.create({
      data: {
        code: data.code,
        description: data.description,
        type: data.type,
        value: data.value,
        maxDiscount: data.maxDiscount,
        minOrderValue: data.minOrderValue,
        startDate: new Date(data.startDate),
        endDate: new Date(data.endDate),
        maxUses: data.maxUses,
        isPublic: data.isPublic,
      },
    });

    successResponse(res, coupon, "Coupon created", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Cập nhật coupon
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const updateCoupon = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "coupon id");
    const data = couponUpdateSchema.parse(req.body);

    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) {
      errorResponse(res, ErrorVi.COUPON_NOT_FOUND, 404);
      return;
    }

    const patch: Prisma.CouponUpdateInput = {};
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
    if (data.startDate !== undefined)
      patch.startDate = new Date(data.startDate);
    if (data.endDate !== undefined) patch.endDate = new Date(data.endDate);

    const coupon = await prisma.coupon.update({
      where: { id },
      data: patch,
    });

    successResponse(res, coupon, "Coupon updated");
  } catch (err) {
    next(err);
  }
};

/**
 * Xóa coupon
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const deleteCoupon = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "coupon id");
    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) {
      errorResponse(res, ErrorVi.COUPON_NOT_FOUND, 404);
      return;
    }

    await prisma.coupon.update({ where: { id }, data: { status: "archived" } });
    successResponse(res, null, "Coupon archived");
  } catch (err) {
    next(err);
  }
};

/**
 * Thu thập coupon
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const collectCoupon = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { code } = z.object({ code: z.string() }).parse(req.body);
    const userId = req.user!.id;

    const coupon = await prisma.coupon.findFirst({
      where: {
        code: code.toUpperCase(),
        status: "active",
        isPublic: true,
        startDate: { lte: new Date() },
        endDate: { gte: new Date() },
      },
    });

    if (!coupon) {
      errorResponse(res, ErrorVi.COUPON_UNAVAILABLE, 404);
      return;
    }

    const existing = await prisma.userCoupon.findUnique({
      where: { userId_couponId: { userId, couponId: coupon.id } },
    });

    if (existing) {
      errorResponse(res, ErrorVi.COUPON_ALREADY_COLLECTED, 409);
      return;
    }

    const userCoupon = await prisma.userCoupon.create({
      data: { userId, couponId: coupon.id },
      include: { coupon: true },
    });

    successResponse(res, userCoupon, "Coupon collected", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách coupon của người dùng
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const getMyCoupons = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);

    const [userCoupons, total] = await Promise.all([
      prisma.userCoupon.findMany({
        where: { userId: req.user!.id },
        skip,
        take: limit,
        include: { coupon: true },
        orderBy: { collectedAt: "desc" },
      }),
      prisma.userCoupon.count({ where: { userId: req.user!.id } }),
    ]);

    paginatedResponse(
      res,
      userCoupons,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Xác thực coupon
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const validateCoupon = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { code, orderValue } = z
      .object({ code: z.string(), orderValue: z.number().positive() })
      .parse(req.body);

    const coupon = await prisma.coupon.findFirst({
      where: {
        code: code.toUpperCase(),
        status: "active",
        startDate: { lte: new Date() },
        endDate: { gte: new Date() },
      },
    });

    if (!coupon) {
      errorResponse(res, ErrorVi.COUPON_INVALID, 400);
      return;
    }

    if (Number(coupon.minOrderValue) > orderValue) {
      errorResponse(
        res,
        `Đơn hàng tối thiểu ${coupon.minOrderValue} VND để dùng mã này`,
        400,
      );
      return;
    }

    if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
      errorResponse(res, ErrorVi.COUPON_USAGE_LIMIT, 400);
      return;
    }

    let discount = 0;
    if (coupon.type === "percent") {
      discount = (orderValue * Number(coupon.value)) / 100;
      if (coupon.maxDiscount)
        discount = Math.min(discount, Number(coupon.maxDiscount));
    } else {
      discount = Number(coupon.value);
    }
    discount = Math.min(discount, orderValue);

    successResponse(res, { coupon, discount }, "Coupon is valid");
  } catch (err) {
    next(err);
  }
};
