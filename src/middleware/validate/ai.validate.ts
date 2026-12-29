import { z } from 'zod';

export const recommendationBodySchema = z.object({
  productId: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(12).optional(),
});

export const createChatSessionSchema = z.object({
  guestId: z.string().uuid().optional(),
});

export const chatPageContextSchema = z.object({
  productId: z.string().min(1),
  productName: z.string().max(300).optional(),
  selectedSizeId: z.string().max(64).optional(),
  selectedSizeLabel: z.string().max(32).optional(),
});

export const chatMessageSchema = z.object({
  sessionId: z.string().min(1),
  message: z.string().min(1).max(2000),
  guestId: z.string().uuid().optional(),
  pageContext: chatPageContextSchema.optional(),
});

export const chatSessionParamsSchema = z.object({
  sessionId: z.string().min(1),
});

export const chatHistoryQuerySchema = z.object({
  guestId: z.string().uuid().optional(),
});
