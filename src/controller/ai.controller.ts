import { Response } from 'express';
import { asyncHandler } from '../common/utils/async-handler';
import { successResponse } from '../common/utils/response';
import { AuthRequest } from '../middleware/auth.middleware';
import { aiRecommendationService } from '../service/ai/ai-recommendation.service';
import { aiChatService } from '../service/ai/ai-chat.service';
import {
  recommendationBodySchema,
  createChatSessionSchema,
  chatMessageSchema,
  chatSessionParamsSchema,
  chatHistoryQuerySchema,
} from '../middleware/validate/ai.validate';

export const postRecommendations = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = recommendationBodySchema.parse(req.body ?? {});
    const result = await aiRecommendationService.getRecommendations({
      userId: req.user?.id,
      productId: body.productId,
      limit: body.limit,
    });
    successResponse(res, result, 'Recommendations generated');
  },
);

export const postChatSession = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = createChatSessionSchema.parse(req.body ?? {});
    const payload = await aiChatService.createSession(req.user?.id, body.guestId);
    successResponse(res, payload, 'Chat session created', 201);
  },
);

export const postChatMessage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = chatMessageSchema.parse(req.body);
    const result = await aiChatService.sendMessage({
      sessionId: body.sessionId,
      message: body.message,
      userId: req.user?.id,
      guestId: body.guestId,
    });
    successResponse(res, result, 'Reply generated');
  },
);

export const getChatMessages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { sessionId } = chatSessionParamsSchema.parse(req.params);
    const query = chatHistoryQuerySchema.parse(req.query);
    const result = await aiChatService.getSessionMessages(
      sessionId,
      req.user?.id,
      query.guestId,
    );
    successResponse(res, result, 'Chat history retrieved');
  },
);
