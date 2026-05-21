import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { respondSuccess } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { aiRecommendationService } from "../service/ai/ai-recommendation.service";
import { aiChatService } from "../service/ai/ai-chat.service";

/**
 * Tạo gợi ý sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const postRecommendations = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await aiRecommendationService.getRecommendationsFromBody(
      req.body,
      req.user?.id,
    );
    respondSuccess(res, result);
  },
);

/**
 * Tạo phiên chat
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const postChatSession = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await aiChatService.createSessionFromBody(
      req.body,
      req.user?.id,
    );
    respondSuccess(res, result);
  },
);

/**
 * Gửi tin nhắn chat
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const postChatMessage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await aiChatService.sendMessageFromBody(
      req.body,
      req.user?.id,
    );
    respondSuccess(res, result);
  },
);

/**
 * Lấy lịch sử chat
 * @param req - Request
 * @param res - Response
 * @returns void
 */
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
