import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import {
  PRODUCT_QUESTION_LIMITS,
  PRODUCT_QUESTION_STATUS,
  type ProductQuestionStatus,
} from "../common/constants/product-question.constants";
import { productQuestionRepository } from "../repository/product-question.repository";

const parseStatus = (raw?: string): ProductQuestionStatus | null => {
  if (!raw || raw === "all") return null;
  if (
    raw === PRODUCT_QUESTION_STATUS.PENDING ||
    raw === PRODUCT_QUESTION_STATUS.ANSWERED ||
    raw === PRODUCT_QUESTION_STATUS.HIDDEN
  ) {
    return raw;
  }
  throw new AppError(ErrorMessages.QUESTION_STATUS_INVALID, 400);
};

export const productQuestionService = {
  async listAnswered(productId: string, pagination: { skip: number; limit: number }) {
    const product = await productQuestionRepository.findSellableProduct(productId);
    if (!product) throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);

    const [data, total] = await productQuestionRepository.listAnsweredByProduct(
      productId,
      pagination.skip,
      pagination.limit,
    );
    return {
      data,
      total,
      message: SuccessMessages.QUESTION_LIST_RETRIEVED,
      statusCode: 200,
    };
  },

  async create(userId: string, productId: string, content: string) {
    const product = await productQuestionRepository.findSellableProduct(productId);
    if (!product || !product.isActive) {
      throw new AppError(ErrorMessages.QUESTION_PRODUCT_UNAVAILABLE, 400);
    }

    const counts = await productQuestionRepository.countByUserAndProduct(userId, productId);
    if (counts.pendingCount >= PRODUCT_QUESTION_LIMITS.PENDING_PER_PRODUCT) {
      throw new AppError(ErrorMessages.QUESTION_PENDING_EXISTS, 400);
    }
    if (counts.openCount >= PRODUCT_QUESTION_LIMITS.OPEN_PER_PRODUCT) {
      throw new AppError(ErrorMessages.QUESTION_LIMIT_REACHED, 400);
    }

    const created = await productQuestionRepository.create({ userId, productId, content });
    return {
      data: created,
      message: SuccessMessages.QUESTION_CREATED,
      statusCode: 201,
    };
  },

  async listAdmin(
    query: { status?: string; search?: string },
    pagination: { skip: number; limit: number },
  ) {
    const status = parseStatus(query.status);
    const search = query.search?.trim() ? query.search.trim().slice(0, 100) : null;
    const [data, total] = await productQuestionRepository.listAdmin(
      { status, search },
      pagination.skip,
      pagination.limit,
    );
    return {
      data,
      total,
      message: SuccessMessages.QUESTION_LIST_RETRIEVED,
      statusCode: 200,
    };
  },

  async answer(id: string, answer: string, adminId: string) {
    const existing = await productQuestionRepository.findById(id);
    if (!existing) throw new AppError(ErrorMessages.QUESTION_NOT_FOUND, 404);
    if (existing.status === PRODUCT_QUESTION_STATUS.HIDDEN) {
      throw new AppError(ErrorMessages.QUESTION_ALREADY_HIDDEN, 400);
    }

    const updated = await productQuestionRepository.answer(id, answer, adminId);
    if (!updated) throw new AppError(ErrorMessages.QUESTION_NOT_FOUND, 404);
    return {
      data: updated,
      message:
        existing.status === PRODUCT_QUESTION_STATUS.ANSWERED
          ? "Đã cập nhật câu trả lời"
          : SuccessMessages.QUESTION_ANSWERED,
      statusCode: 200,
    };
  },

  async hide(id: string) {
    const existing = await productQuestionRepository.findById(id);
    if (!existing) throw new AppError(ErrorMessages.QUESTION_NOT_FOUND, 404);
    if (existing.status === PRODUCT_QUESTION_STATUS.HIDDEN) {
      throw new AppError(ErrorMessages.QUESTION_ALREADY_HIDDEN, 400);
    }

    const updated = await productQuestionRepository.hide(id);
    if (!updated) throw new AppError(ErrorMessages.QUESTION_ALREADY_HIDDEN, 400);
    return {
      data: updated,
      message: SuccessMessages.QUESTION_HIDDEN,
      statusCode: 200,
    };
  },

  async unhide(id: string) {
    const existing = await productQuestionRepository.findById(id);
    if (!existing) throw new AppError(ErrorMessages.QUESTION_NOT_FOUND, 404);
    if (existing.status !== PRODUCT_QUESTION_STATUS.HIDDEN) {
      throw new AppError(ErrorMessages.QUESTION_STATUS_INVALID, 400);
    }

    const updated = await productQuestionRepository.unhide(id);
    if (!updated) throw new AppError(ErrorMessages.QUESTION_STATUS_INVALID, 400);
    return {
      data: updated,
      message: "Đã hiện lại câu hỏi",
      statusCode: 200,
    };
  },
};
