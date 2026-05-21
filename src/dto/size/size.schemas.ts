import { z } from "zod";
import { SIZE_CATEGORY_TYPES } from "../../common/constants/size.constants";

export const sizeCreateSchema = z.object({
  value: z.number().int().min(1),
  description: z.string().max(200).optional(),
  type: z.enum(SIZE_CATEGORY_TYPES),
});

export const sizeUpdateSchema = sizeCreateSchema.partial();

export type SizeCreateInput = z.infer<typeof sizeCreateSchema>;
export type SizeUpdateInput = z.infer<typeof sizeUpdateSchema>;
