import { z } from "zod";

/** DB `size.value` is text — supports labels (L, XL) and numeric strings (32). */
export const sizeValueSchema = z.preprocess(
  (val) => {
    if (val === null || val === undefined) return val;
    return String(val).trim();
  },
  z
    .string({ required_error: "Giá trị size là bắt buộc" })
    .min(1, "Giá trị size không được để trống")
    .max(32, "Giá trị size tối đa 32 ký tự"),
);

export const sizeCreateSchema = z.object({
  value: sizeValueSchema,
  description: z.string().max(500).optional().nullable(),
  type: z.string().trim().min(1, "Loại danh mục là bắt buộc").max(50),
});

export const sizeUpdateSchema = sizeCreateSchema.partial();

export type SizeCreateInput = z.infer<typeof sizeCreateSchema>;
export type SizeUpdateInput = z.infer<typeof sizeUpdateSchema>;