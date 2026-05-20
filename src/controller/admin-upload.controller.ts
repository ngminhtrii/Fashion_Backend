import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { successResponse } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";

type Uploaded = Express.Multer.File & { path: string; filename: string };

export const uploadBannerImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const file = req.file as Uploaded | undefined;
    if (!file?.path) {
      res.status(400).json({ success: false, message: "Chưa tải lên tệp nào" });
      return;
    }
    successResponse(
      res,
      { url: file.path, publicId: file.filename },
      "Banner image uploaded",
      201,
    );
  },
);
