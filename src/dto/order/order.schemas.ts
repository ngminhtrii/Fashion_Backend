import { z } from 'zod';
import { RETURN_REASON_CATEGORY_VALUES } from '../../common/constants/order.constants';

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

export const shipperDeclineOrderBodySchema = z.object({
  note: z.string().max(500).optional(),
});

export const shipperCodReconciliationQuerySchema = z
  .object({
    from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  })
  .refine(
    ({ from, to }) => {
      const isValidDate = (value: string) => {
        const date = new Date(`${value}T00:00:00.000Z`);
        return (
          !Number.isNaN(date.getTime()) &&
          date.toISOString().slice(0, 10) === value
        );
      };
      return isValidDate(from) && isValidDate(to) && from <= to;
    },
    { message: "Khoảng ngày đối soát không hợp lệ" },
  );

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

export const submitReturnRequestBodySchema = z.object({
  reasonCategory: z.enum(
    RETURN_REASON_CATEGORY_VALUES as [string, ...string[]],
  ),
  description: z.string().min(10).max(1000),
});

export const processReturnRequestBodySchema = z.object({
  status: z.enum(['approved', 'rejected']),
  adminResponse: z.string().max(500).optional(),
});

export const completeReturnRequestBodySchema = z.object({
  note: z.string().max(500).optional(),
});

export const updateReturnTrackingBodySchema = z.object({
  customerReturnTracking: z.string().min(3).max(200),
});
