import { z } from 'zod';

export const recommendationBodySchema = z.object({
  productId: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(12).optional(),
});

export const createChatSessionSchema = z.object({
  guestId: z.string().uuid().optional(),
});

export const chatMessageSchema = z.object({
  sessionId: z.string().min(1),
  message: z.string().min(1).max(2000),
  guestId: z.string().uuid().optional(),
});

export const chatSessionParamsSchema = z.object({
  sessionId: z.string().min(1),
});

export const chatHistoryQuerySchema = z.object({
  guestId: z.string().uuid().optional(),
});
