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
 * Schema thêm nhiều sản phẩm vào giỏ (vd. mua theo set)
 */
export const addCartItemsBatchSchema = z.object({
  items: z
    .array(addCartItemSchema)
    .min(1, "Cần ít nhất 1 sản phẩm")
    .max(20, "Tối đa 20 sản phẩm mỗi lần"),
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
export type AddCartItemsBatchInput = z.infer<typeof addCartItemsBatchSchema>;
export type UpdateCartItemInput = z.infer<typeof updateCartItemSchema>;
export type PreviewOrderInput = z.infer<typeof previewOrderSchema>;
