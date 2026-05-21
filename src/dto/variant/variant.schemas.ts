import { z } from "zod";

export const variantSizeSchema = z.object({
  sizeId: z.string().min(1),
  quantity: z.number().int().min(0),
  sku: z.string().optional(),
});

export const variantCreateSchema = z.object({
  productId: z.string().min(1),
  colorId: z.string().min(1),
  price: z.number().positive(),
  costPrice: z.number().positive(),
  percentDiscount: z.number().int().min(0).max(100).optional().default(0),
  sizes: z.array(variantSizeSchema).min(1),
});

export const variantUpdateSchema = z.object({
  colorId: z.string().min(1).optional(),
  price: z.number().positive().optional(),
  costPrice: z.number().positive().optional(),
  percentDiscount: z.number().int().min(0).max(100).optional(),
  sizes: z
    .array(
      z.object({
        id: z.string().min(1).optional(),
        sizeId: z.string().min(1),
        quantity: z.number().int().min(0),
        sku: z.string().optional(),
        isSizeAvailable: z.boolean().optional(),
      }),
    )
    .optional(),
});

export const toggleVariantStatusSchema = z.object({
  isActive: z.boolean(),
});

export type VariantCreateInput = z.infer<typeof variantCreateSchema>;
export type VariantUpdateInput = z.infer<typeof variantUpdateSchema>;
