import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { successResponse } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { homepageSettingService } from "../service/homepage-setting.service";

export const getHomepageSettings = asyncHandler(
  async (_req, res: Response): Promise<void> => {
    const result = await homepageSettingService.getPublic();
    successResponse(res, result.data, result.message);
  },
);

export const putHomepageSettings = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await homepageSettingService.update(req.body);
    successResponse(res, result.data, result.message);
  },
);
