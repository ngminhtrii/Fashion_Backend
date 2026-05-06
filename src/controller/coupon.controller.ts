import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/database';
import { successResponse, errorResponse, paginatedResponse, buildPagination } from '../common/utils/response';
import { getPaginationParams } from '../common/utils/pagination';
import { AuthRequest } from '../middleware/auth.middleware';

export const getCoupons = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const isAdmin = req.user?.role === 'ADMIN';

    const where = isAdmin
      ? {}
      : { status: 'ACTIVE' as const, isPublic: true, startDate: { lte: new Date() }, endDate: { gte: new Date() } };

    const [coupons, total] = await Promise.all([
      prisma.coupon.findMany({
        where,
        skip, take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.coupon.count({ where }),
    ]);

    paginatedResponse(res, coupons, buildPagination(page, limit, total));
  } catch (err) { next(err); }
};

export const getCouponById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const coupon = await prisma.coupon.findUnique({ where: { id: req.params.id } });
    if (!coupon) { errorResponse(res, 'Coupon not found', 404); return; }
    successResponse(res, coupon, 'Coupon retrieved');
  } catch (err) { next(err); }
};

const couponSchema = z.object({
  code: z.string().min(3).max(50).toUpperCase(),
  description: z.string().min(5),
  type: z.enum(['PERCENT', 'FIXED']),
  value: z.number().positive(),
  maxDiscount: z.number().positive().optional(),
  minOrderValue: z.number().min(0),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  maxUses: z.number().int().positive().optional(),
  isPublic: z.boolean().optional().default(true),
});

export const createCoupon = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = couponSchema.parse(req.body);

    const existing = await prisma.coupon.findUnique({ where: { code: data.code } });
    if (existing) { errorResponse(res, 'Coupon code already exists', 409); return; }

    const coupon = await prisma.coupon.create({
      data: {
        ...data,
        type: data.type as string,
        startDate: new Date(data.startDate as string),
        endDate: new Date(data.endDate as string),
      },
    });

    successResponse(res, coupon, 'Coupon created', 201);
  } catch (err) { next(err); }
};

export const updateCoupon = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const data = couponSchema.partial().parse(req.body);

    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) { errorResponse(res, 'Coupon not found', 404); return; }

    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        ...data,
        ...(data.type && { type: data.type as string }),
        startDate: data.startDate ? new Date(data.startDate as string) : undefined,
        endDate: data.endDate ? new Date(data.endDate as string) : undefined,
      },
    });

    successResponse(res, coupon, 'Coupon updated');
  } catch (err) { next(err); }
};

export const deleteCoupon = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const existing = await prisma.coupon.findUnique({ where: { id } });
    if (!existing) { errorResponse(res, 'Coupon not found', 404); return; }

    await prisma.coupon.update({ where: { id }, data: { status: 'ARCHIVED' } });
    successResponse(res, null, 'Coupon archived');
  } catch (err) { next(err); }
};

export const collectCoupon = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { code } = z.object({ code: z.string() }).parse(req.body);
    const userId = req.user!.id;

    const coupon = await prisma.coupon.findFirst({
      where: { code: code.toUpperCase(), status: 'ACTIVE', isPublic: true, startDate: { lte: new Date() }, endDate: { gte: new Date() } },
    });

    if (!coupon) { errorResponse(res, 'Coupon not found or not available', 404); return; }

    const existing = await prisma.userCoupon.findUnique({
      where: { userId_couponId: { userId, couponId: coupon.id } },
    });

    if (existing) { errorResponse(res, 'You have already collected this coupon', 409); return; }

    const userCoupon = await prisma.userCoupon.create({
      data: { userId, couponId: coupon.id },
      include: { coupon: true },
    });

    successResponse(res, userCoupon, 'Coupon collected', 201);
  } catch (err) { next(err); }
};

export const getMyCoupons = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);

    const [userCoupons, total] = await Promise.all([
      prisma.userCoupon.findMany({
        where: { userId: req.user!.id },
        skip, take: limit,
        include: { coupon: true },
        orderBy: { collectedAt: 'desc' },
      }),
      prisma.userCoupon.count({ where: { userId: req.user!.id } }),
    ]);

    paginatedResponse(res, userCoupons, buildPagination(page, limit, total));
  } catch (err) { next(err); }
};

export const validateCoupon = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { code, orderValue } = z.object({ code: z.string(), orderValue: z.number().positive() }).parse(req.body);

    const coupon = await prisma.coupon.findFirst({
      where: {
        code: code.toUpperCase(),
        status: 'ACTIVE',
        startDate: { lte: new Date() },
        endDate: { gte: new Date() },
      },
    });

    if (!coupon) { errorResponse(res, 'Invalid or expired coupon', 400); return; }

    if (Number(coupon.minOrderValue) > orderValue) {
      errorResponse(res, `Minimum order value is ${coupon.minOrderValue}`, 400);
      return;
    }

    if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
      errorResponse(res, 'Coupon has reached its usage limit', 400);
      return;
    }

    let discount = 0;
    if (coupon.type === 'PERCENT') {
      discount = (orderValue * Number(coupon.value)) / 100;
      if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount));
    } else {
      discount = Number(coupon.value);
    }
    discount = Math.min(discount, orderValue);

    successResponse(res, { coupon, discount }, 'Coupon is valid');
  } catch (err) { next(err); }
};
