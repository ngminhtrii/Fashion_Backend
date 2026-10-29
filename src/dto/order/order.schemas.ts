import { z } from 'zod';

export const createOrderSchema = z.object({
  addressId: z.string().min(1),
  paymentMethod: z.enum(['cod', 'vnpay']),
  note: z.string().max(500).optional(),
  couponCode: z.string().optional(),
});

export const cancelOrderBodySchema = z.object({
  reason: z.string().min(5),
});

export const updateOrderStatusBodySchema = z.object({
  status: z.enum(["confirmed", "preparing"]),
  note: z.string().optional(),
});

export const assignShipperBodySchema = z.object({
  shipperId: z.string().min(1),
  note: z.string().optional(),
});

export const confirmOrderBodySchema = z.object({
  note: z.string().optional(),
});

export const updateShippingStatusBodySchema = z.object({
  status: z.enum([
    "pending",
    "packing",
    "shipping",
    "delivered",
    "delivery_failed",
    "returned",
  ]),
  note: z.string().optional(),
});

export const markDeliveryFailedBodySchema = z.object({
  note: z.string().min(5),
});

export const refundOrderBodySchema = z.object({
  partial: z.boolean().optional().default(false),
  note: z.string().optional(),
});

export const processCancelRequestBodySchema = z.object({
  status: z.enum(['approved', 'rejected']),
  adminResponse: z.string().optional(),
});
