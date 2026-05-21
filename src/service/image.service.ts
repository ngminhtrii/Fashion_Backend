import { cloudinary } from "../config/cloudinary";
import { AppError } from "../exceptions/app-error";
import { ErrorVi } from "../common/constants/error-messages.vi";
import { SuccessVi } from "../common/constants/success-messages.vi";
import { imageRepository } from "../repository/image.repository";

type UploadFile =
  | (Express.Multer.File & { path: string; filename: string })
  | undefined;

/**
 * Xóa tài sản Cloudinary
 * @param publicId ID public của tài sản
 */
const destroyCloudinaryAsset = async (publicId: string | null | undefined) => {
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId).catch(() => undefined);
};

/**
 * Yêu cầu người dùng có ảnh đại diện
 * @param userId ID người dùng
 * @returns Promise<{ id: string; avatarUrl: string | null; avatarPublicId: string | null }>
 */
const requireUserWithAvatar = async (userId: string) => {
  const user = await imageRepository.findUserAvatarFields(userId);
  if (!user) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);
  return user;
};

export const imageService = {
  /**
   * Tải ảnh đại diện
   * @param userId ID người dùng
   * @param file Tệp ảnh
   * @returns Promise<{ data: { avatarUrl: string }; message: string }>
   */
  async uploadAvatar(userId: string, file: UploadFile) {
    if (!file?.path) {
      throw new AppError(ErrorVi.NO_FILE_UPLOADED, 400);
    }

    const user = await requireUserWithAvatar(userId);
    await destroyCloudinaryAsset(user.avatarPublicId);
    await imageRepository.updateAvatar(userId, file.path, file.filename);

    return {
      data: { avatarUrl: file.path },
      message: SuccessVi.AVATAR_UPLOADED,
    };
  },

  /**
   * Xóa ảnh đại diện
   * @param userId ID người dùng
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteAvatar(userId: string) {
    const user = await requireUserWithAvatar(userId);
    if (!user.avatarPublicId) {
      throw new AppError(ErrorVi.NO_AVATAR, 400);
    }

    await destroyCloudinaryAsset(user.avatarPublicId);
    await imageRepository.clearAvatar(userId);

    return { data: null, message: SuccessVi.AVATAR_DELETED };
  },
};
