import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { respondSuccess } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { adminUploadService } from "../service/admin-upload.service";

/**
 * Tải ảnh banner lên
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const uploadBannerImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = adminUploadService.uploadBannerImage(
      req.file as
        | (Express.Multer.File & { path: string; filename: string })
        | undefined,
    );
    respondSuccess(res, result);
  },
);
