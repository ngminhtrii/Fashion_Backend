import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import { reviewRepository } from "../repository/review.repository";
import { attachReviewImages } from "../repository/review-image.repository";

const buildAdminListWhere = (isActive?: string): { deletedAt: null; isActive?: boolean } => {
  const where: { deletedAt: null; isActive?: boolean } = { deletedAt: null };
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
   * @returns Danh sách đánh giá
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
      data: await attachReviewImages(reviews),
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Lấy đánh giá theo ID
   * @param id ID đánh giá
   * @returns Đánh giá
   */
  async getReviewById(id: string) {
    const review = await reviewRepository.findDetailById(id);
    if (!review) {
      throw new AppError(ErrorMessages.REVIEW_NOT_FOUND, 404);
    }

    const [reviewWithImages] = await attachReviewImages([review]);
    return {
      data: reviewWithImages,
      message: SuccessMessages.REVIEW_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Bật/tắt trạng thái đánh giá
   * @param id ID đánh giá
   * @param isActive Trạng thái
   * @returns Đánh giá
   */
  async toggleReviewStatus(id: string, isActive: boolean) {
    const review = await reviewRepository.findActiveById(id);
    if (!review) {
      throw new AppError(ErrorMessages.REVIEW_NOT_FOUND, 404);
    }

    const updatedReview = await reviewRepository.updateStatus(id, isActive);
    return {
      data: updatedReview,
      message: isActive
        ? SuccessMessages.REVIEW_ACTIVATED
        : SuccessMessages.REVIEW_DEACTIVATED,
      statusCode: 200,
    };
  },
};
