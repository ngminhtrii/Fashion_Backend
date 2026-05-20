import { z } from "zod";

/**
 * Schema phản hồi JSON từ Gemini khi gợi ý sản phẩm
 */
export const recommendationOutputSchema = z.object({
  productIds: z.array(z.string()).max(20),
  reason: z.string().max(500).optional(),
});

export type RecommendationOutput = z.infer<typeof recommendationOutputSchema>;
