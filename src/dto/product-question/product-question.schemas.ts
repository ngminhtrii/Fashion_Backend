import { z } from "zod";
import { PRODUCT_QUESTION_LIMITS } from "../../common/constants/product-question.constants";

export const createProductQuestionSchema = z.object({
  content: z
    .string()
    .trim()
    .min(
      PRODUCT_QUESTION_LIMITS.CONTENT_MIN,
      `Câu hỏi cần ít nhất ${PRODUCT_QUESTION_LIMITS.CONTENT_MIN} ký tự`,
    )
    .max(
      PRODUCT_QUESTION_LIMITS.CONTENT_MAX,
      `Câu hỏi không được quá ${PRODUCT_QUESTION_LIMITS.CONTENT_MAX} ký tự`,
    ),
});

export const answerProductQuestionSchema = z.object({
  answer: z
    .string()
    .trim()
    .min(
      PRODUCT_QUESTION_LIMITS.ANSWER_MIN,
      `Câu trả lời cần ít nhất ${PRODUCT_QUESTION_LIMITS.ANSWER_MIN} ký tự`,
    )
    .max(
      PRODUCT_QUESTION_LIMITS.ANSWER_MAX,
      `Câu trả lời không được quá ${PRODUCT_QUESTION_LIMITS.ANSWER_MAX} ký tự`,
    ),
});

export type CreateProductQuestionInput = z.infer<typeof createProductQuestionSchema>;
export type AnswerProductQuestionInput = z.infer<typeof answerProductQuestionSchema>;
