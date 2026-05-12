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
  status: z.enum(['confirmed', 'shipping', 'delivered']),
  note: z.string().optional(),
});

export const processCancelRequestBodySchema = z.object({
  status: z.enum(['approved', 'rejected']),
  adminResponse: z.string().optional(),
});
