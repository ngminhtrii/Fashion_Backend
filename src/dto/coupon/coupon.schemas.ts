import { z } from "zod";

const dateLike = z
  .string()
  .min(1)
  .refine((s) => !Number.isNaN(new Date(s).getTime()), "Invalid date");

const couponFields = {
  code: z.string().min(3).max(50).toUpperCase(),
  description: z.string().min(5),
  type: z.enum(["percent", "fixed"]),
  value: z.number().positive(),
  maxDiscount: z.number().nonnegative().optional(),
  minOrderValue: z.number().min(0),
  startDate: dateLike,
  endDate: dateLike,
  maxUses: z.number().int().positive().optional(),
  isPublic: z.boolean().optional().default(true),
};

/**
 * Schema tạo coupon
 * @returns z.ZodObject
 */
export const couponCreateSchema = z.object(couponFields);

/**
 * Schema cập nhật coupon
 * @returns z.ZodObject
 */
export const couponUpdateSchema = couponCreateSchema.partial().extend({
  status: z.enum(["active", "inactive", "expired", "archived"]).optional(),
});

/**
 * Schema thu thập coupon
 * @returns z.ZodObject
 */
export const collectCouponSchema = z.object({ code: z.string() });

/**
 * Schema xác thực coupon
 * @returns z.ZodObject
 */
export const validateCouponSchema = z.object({
  code: z.string(),
  orderValue: z.number().positive(),
});

export type CouponCreateInput = z.infer<typeof couponCreateSchema>;
export type CouponUpdateInput = z.infer<typeof couponUpdateSchema>;
