import { z } from "zod";

export const sizeCreateSchema = z.object({
  value: z.number().int().min(1),
  description: z.string().max(200).optional(),
  type: z.string().trim().min(1).max(50),
});

export const sizeUpdateSchema = sizeCreateSchema.partial();

export type SizeCreateInput = z.infer<typeof sizeCreateSchema>;
export type SizeUpdateInput = z.infer<typeof sizeUpdateSchema>;
