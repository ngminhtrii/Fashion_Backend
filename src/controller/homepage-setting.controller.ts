import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { respondSuccess } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { homepageSettingService } from "../service/homepage-setting.service";

export const getHomepageSettings = asyncHandler(
  async (_req, res: Response): Promise<void> => {
    const result = await homepageSettingService.getPublic();
    respondSuccess(res, result);
  },
);

export const putHomepageSettings = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await homepageSettingService.update(req.body);
    respondSuccess(res, result);
  },
);
