import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import prisma from "../config/database";
import {
  successResponse,
  errorResponse,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { ErrorVi } from "../common/constants/error-messages.vi";
import { SuccessVi } from "../common/constants/success-messages.vi";

/**
 * Lấy tất cả đánh giá
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getAllReviews = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { search, isActive } = req.query;
    const where: any = { deletedAt: null };
    if (isActive !== undefined) where.isActive = isActive === "true";

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        skip,
        take: limit,
        include: {
          user: {
            select: { id: true, name: true, email: true, avatarUrl: true },
          },
          product: { select: { id: true, name: true, slug: true } },
          orderItem: { select: { productName: true, image: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.review.count({ where }),
    ]);

    paginatedResponse(
      res,
      reviews,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy đánh giá theo ID
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getReviewById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const review = await prisma.review.findFirst({
      where: { id: readPathParam(req.params.id, "review id"), deletedAt: null },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
        product: { select: { id: true, name: true, slug: true } },
        orderItem: { select: { productName: true, image: true } },
        likes: { select: { userId: true } },
      },
    });

    if (!review) {
      errorResponse(res, ErrorVi.REVIEW_NOT_FOUND, 404);
      return;
    }
    successResponse(res, review, "Review retrieved");
  } catch (err) {
    next(err);
  }
};

/**
 * Bật/tắt trạng thái đánh giá
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const toggleReviewStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "review id");
    const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);

    const existing = await prisma.review.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.REVIEW_NOT_FOUND, 404);
      return;
    }

    const review = await prisma.review.update({
      where: { id },
      data: { isActive },
    });
    successResponse(
      res,
      review,
      `Review ${isActive ? "activated" : "deactivated"}`,
    );
  } catch (err) {
    next(err);
  }
};
