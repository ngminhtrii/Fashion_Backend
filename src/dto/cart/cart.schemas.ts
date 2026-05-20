import { z } from "zod";

/**
 * Schema để thêm sản phẩm vào giỏ hàng
 */
export const addCartItemSchema = z.object({
  variantId: z.string().min(1),
  sizeId: z.string().min(1),
  quantity: z.number().int().min(1),
});

/**
 * Schema để cập nhật số lượng sản phẩm trong giỏ hàng
 */
export const updateCartItemSchema = z.object({
  quantity: z.number().int().min(1),
});

/**
 * Schema để chọn/bỏ chọn sản phẩm trong giỏ hàng
 */
export const toggleCartItemSelectSchema = z.object({
  isSelected: z.boolean(),
});

/**
 * Schema để chọn tất cả sản phẩm trong giỏ hàng
 */
export const selectAllCartItemsSchema = z.object({
  isSelected: z.boolean(),
});

/**
 * Schema để xem trước đơn hàng
 */
export const previewOrderSchema = z.object({
  couponCode: z.string().optional(),
});

export type AddCartItemInput = z.infer<typeof addCartItemSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
export type PreviewOrderInput = z.infer<typeof previewOrderSchema>;
