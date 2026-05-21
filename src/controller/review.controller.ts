import { Request, Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam, firstQueryString } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { reviewService } from "../service/review.service";
import { toggleReviewStatusSchema } from "../dto/review/review.schemas";

/**
 * Lấy tất cả đánh giá (admin)
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getAllReviews = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await reviewService.getAllReviews(
      { isActive: firstQueryString(req.query.isActive) },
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
 * Lấy đánh giá theo ID
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getReviewById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "review id");
    const result = await reviewService.getReviewById(id);
    respondSuccess(res, result);
  },
);

/**
 * Bật/tắt trạng thái đánh giá
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const toggleReviewStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "review id");
    const { isActive } = toggleReviewStatusSchema.parse(req.body);
    const result = await reviewService.toggleReviewStatus(id, isActive);
    respondSuccess(res, result);
  },
);
