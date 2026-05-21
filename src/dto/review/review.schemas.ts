import { z } from "zod";

export const toggleReviewStatusSchema = z.object({
  isActive: z.boolean(),
});
