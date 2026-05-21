import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { respondSuccess } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { imageService } from "../service/image.service";

type AvatarUploadFile = Express.Multer.File & {
  path: string;
  filename: string;
};

/**
 * Tải ảnh đại diện
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const uploadAvatar = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await imageService.uploadAvatar(
      req.user!.id,
      req.file as AvatarUploadFile | undefined,
    );
    respondSuccess(res, result);
  },
);

/**
 * Xóa ảnh đại diện
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteAvatar = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await imageService.deleteAvatar(req.user!.id);
    respondSuccess(res, result);
  },
);
