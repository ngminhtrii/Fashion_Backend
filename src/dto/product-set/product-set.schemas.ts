import { z } from "zod";
import { PRODUCT_SET_SALE_STATUS } from "../../common/constants/product-set.constants";

const productSetItemSchema = z.object({
  productId: z.string().min(1, "productId là bắt buộc"),
  defaultVariantId: z.string().min(1).nullable().optional(),
  roleLabel: z.string().max(100).nullable().optional(),
  isRequired: z.boolean().optional().default(true),
  displayOrder: z.number().int().min(0).optional().default(0),
});

const saleStatusSchema = z.enum([
  PRODUCT_SET_SALE_STATUS.SELLING,
  PRODUCT_SET_SALE_STATUS.PAUSED,
  PRODUCT_SET_SALE_STATUS.STOPPED,
]);

export const createProductSetSchema = z.object({
  name: z.string().trim().min(2).max(150),
  description: z.string().max(2000).nullable().optional(),
  saleStatus: saleStatusSchema.optional().default(PRODUCT_SET_SALE_STATUS.SELLING),
  displayOrder: z.number().int().min(0).optional().default(0),
  items: z.array(productSetItemSchema).min(2, "Set cần ít nhất 2 sản phẩm"),
});

export const updateProductSetSchema = z.object({
  name: z.string().trim().min(2).max(150).optional(),
  description: z.string().max(2000).nullable().optional(),
  saleStatus: saleStatusSchema.optional(),
  displayOrder: z.number().int().min(0).optional(),
  items: z
    .array(productSetItemSchema)
    .min(2, "Set cần ít nhất 2 sản phẩm")
    .optional(),
});

export const toggleProductSetStatusSchema = z.object({
  saleStatus: saleStatusSchema,
});

export const listProductSetsQuerySchema = z.object({
  isActive: z.enum(["true", "false"]).optional(),
  saleStatus: saleStatusSchema.optional(),
});

export const updateProductSetImageVisibilitySchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().min(1),
        isVisible: z.boolean(),
      }),
    )
    .min(1),
});

export type CreateProductSetBody = z.infer<typeof createProductSetSchema>;
export type UpdateProductSetBody = z.infer<typeof updateProductSetSchema>;
export type ToggleProductSetStatusBody = z.infer<
  typeof toggleProductSetStatusSchema
>;
export type UpdateProductSetImageVisibilityBody = z.infer<
  typeof updateProductSetImageVisibilitySchema
>;
