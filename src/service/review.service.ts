import type { Prisma } from "@prisma/client";
import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import { reviewRepository } from "../repository/review.repository";

const buildAdminListWhere = (isActive?: string): Prisma.ReviewWhereInput => {
  const where: Prisma.ReviewWhereInput = { deletedAt: null };
  if (isActive !== undefined) {
    where.isActive = isActive === "true";
  }
  return where;
};

export const reviewService = {
  /**
   * Lấy danh sách đánh giá (admin)
   * @param query Query
   * @param pagination Pagination
   * @returns Promise<{ data: Review[]; total: number; message: string }>
   */
  async getAllReviews(
    query: { isActive?: string },
    pagination: { skip: number; limit: number },
  ) {
    const where = buildAdminListWhere(query.isActive);
    const [reviews, total] = await reviewRepository.listAdmin(
      where,
      pagination.skip,
      pagination.limit,
    );
    return {
      data: reviews,
      total,
      message: SuccessMessages.LIST_RETRIEVED,
    };
  },

  /**
   * Lấy đánh giá theo ID
   * @param id ID đánh giá
   * @returns Promise<{ data: Review; message: string }>
   */
  async getReviewById(id: string) {
    const review = await reviewRepository.findDetailById(id);
    if (!review) throw new AppError(ErrorMessages.REVIEW_NOT_FOUND, 404);
    return { data: review, message: SuccessMessages.REVIEW_RETRIEVED };
  },

  /**
   * Bật/tắt trạng thái đánh giá
   * @param id ID đánh giá
   * @param isActive Trạng thái
   * @returns Promise<{ data: Review; message: string }>
   */
  async toggleReviewStatus(id: string, isActive: boolean) {
    const existing = await reviewRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorMessages.REVIEW_NOT_FOUND, 404);

    const review = await reviewRepository.updateStatus(id, isActive);
    return {
      data: review,
      message: isActive
        ? SuccessMessages.REVIEW_ACTIVATED
        : SuccessMessages.REVIEW_DEACTIVATED,
    };
  },
};
