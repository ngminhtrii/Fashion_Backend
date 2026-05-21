import { Response, NextFunction } from "express";
import { cloudinary } from "../config/cloudinary";
import prisma from "../config/database";
import { successResponse, errorResponse } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { ErrorVi } from "../common/constants/error-messages.vi";

/**
 * Tải ảnh lên
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const uploadAvatar = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.file) {
      errorResponse(res, ErrorVi.NO_FILE_UPLOADED, 400);
      return;
    }

    const file = req.file as Express.Multer.File & {
      path: string;
      filename: string;
    };

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      errorResponse(res, ErrorVi.USER_NOT_FOUND, 404);
      return;
    }

    if (user.avatarPublicId) {
      await cloudinary.uploader.destroy(user.avatarPublicId).catch(() => {});
    }

    await prisma.user.update({
      where: { id: req.user!.id },
      data: { avatarUrl: file.path, avatarPublicId: file.filename },
    });

    successResponse(
      res,
      { avatarUrl: file.path },
      "Avatar uploaded successfully",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Xóa ảnh
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const deleteAvatar = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      errorResponse(res, ErrorVi.USER_NOT_FOUND, 404);
      return;
    }

    if (!user.avatarPublicId) {
      errorResponse(res, ErrorVi.NO_AVATAR, 400);
      return;
    }

    await cloudinary.uploader.destroy(user.avatarPublicId).catch(() => {});

    await prisma.user.update({
      where: { id: req.user!.id },
      data: { avatarUrl: null, avatarPublicId: null },
    });

    successResponse(res, null, "Avatar deleted");
  } catch (err) {
    next(err);
  }
};
