export const PRODUCT_QUESTION_STATUS = {
  PENDING: "pending",
  ANSWERED: "answered",
  HIDDEN: "hidden",
} as const;

export type ProductQuestionStatus =
  (typeof PRODUCT_QUESTION_STATUS)[keyof typeof PRODUCT_QUESTION_STATUS];

export const PRODUCT_QUESTION_LIMITS = {
  CONTENT_MIN: 10,
  CONTENT_MAX: 500,
  ANSWER_MIN: 2,
  ANSWER_MAX: 1000,
  /** Câu chưa ẩn tối đa trên một sản phẩm, mỗi khách. */
  OPEN_PER_PRODUCT: 5,
  /** Chỉ một câu đang chờ trên một sản phẩm. */
  PENDING_PER_PRODUCT: 1,
} as const;
