import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { respondSuccess } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { aiRecommendationService } from "../service/ai/ai-recommendation.service";
import { aiChatService } from "../service/ai/ai-chat.service";

export const postRecommendations = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await aiRecommendationService.getRecommendationsFromBody(
      req.body,
      req.user?.id,
    );
    respondSuccess(res, result);
  },
);

export const postChatSession = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await aiChatService.createSessionFromBody(
      req.body,
      req.user?.id,
    );
    respondSuccess(res, result);
  },
);

export const postChatMessage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await aiChatService.sendMessageFromBody(
      req.body,
      req.user?.id,
    );
    respondSuccess(res, result);
  },
);

export const getChatMessages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await aiChatService.getSessionMessagesFromRequest(
      req.params,
      req.query,
      req.user?.id,
    );
    respondSuccess(res, result);
  },
);
