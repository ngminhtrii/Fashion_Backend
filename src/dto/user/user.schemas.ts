import { z } from "zod";

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(20).optional(),
  notifyNewProducts: z.boolean().optional(),
});

export const addressSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().min(9).max(20),
  province: z.string().min(1),
  district: z.string().min(1),
  ward: z.string().min(1),
  detail: z.string().min(1),
  isDefault: z.boolean().optional().default(false),
});

export const addressUpdateSchema = addressSchema.partial();

export const wishlistSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).optional(),
});

export const recentlyViewedQuerySchema = z.object({
  range: z.enum(["all", "today", "week"]).optional().default("all"),
});

export const recordProductViewSchema = z.object({
  productId: z.string().min(1),
});

export const createReviewSchema = z.object({
  orderItemId: z.string().min(1),
  orderId: z.string().min(1).optional(),
  rating: z.coerce.number().int().min(1).max(5),
  content: z.string().min(10).max(2000),
});

const removeImageIdsSchema = z
  .union([z.array(z.string().min(1)), z.string()])
  .optional()
  .transform((value) => {
    if (value == null || value === "") return [];
    if (Array.isArray(value)) return value;
    try {
      const parsed = JSON.parse(value) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item)).filter(Boolean);
      }
    } catch {
      return value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
    return [];
  });

export const updateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  content: z.string().min(10).max(2000).optional(),
  removeImageIds: removeImageIdsSchema,
});

export const blockUserSchema = z.object({
  is_block: z.boolean(),
});

export const updateUserRoleSchema = z.object({
  role: z.enum(["user", "admin", "shipper"]),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type AddressInput = z.infer<typeof addressSchema>;
export type AddressUpdateInput = z.infer<typeof addressUpdateSchema>;
export type WishlistInput = z.infer<typeof wishlistSchema>;
export type RecentlyViewedRange = z.infer<
  typeof recentlyViewedQuerySchema
>["range"];
export type RecordProductViewInput = z.infer<typeof recordProductViewSchema>;
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>;
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>;
