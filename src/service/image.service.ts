import {
  applyLocalUploadFieldsToFile,
  deleteLocalUploadFile,
  deleteUploadedFile,
  finalizeLocalUpload,
  UPLOAD_FOLDERS,
} from "../common/utils/file-storage";
import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import { imageRepository } from "../repository/image.repository";

type UploadFile =
  | (Express.Multer.File & { path: string; filename: string })
  | undefined;

const requireUserWithAvatar = async (userId: string) => {
  const user = await imageRepository.findUserAvatarFields(userId);
  if (!user) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);
  return user;
};

export const imageService = {
  async uploadAvatar(userId: string, file: UploadFile) {
    if (!file) {
      throw new AppError(ErrorMessages.NO_FILE_UPLOADED, 400);
    }

    const user = await requireUserWithAvatar(userId);
    const fields = await finalizeLocalUpload(
      file,
      UPLOAD_FOLDERS.avatars,
      `user-${userId.slice(0, 8)}-avatar`,
    );
    const uploaded = applyLocalUploadFieldsToFile(file, fields);

    try {
      await deleteLocalUploadFile(user.avatarPublicId);
      await imageRepository.updateAvatar(
        userId,
        uploaded.path,
        uploaded.filename,
      );
    } catch (err) {
      await deleteUploadedFile(uploaded);
      throw err;
    }

    return {
      data: { avatarUrl: uploaded.path },
      message: SuccessMessages.AVATAR_UPLOADED,
    };
  },

  async deleteAvatar(userId: string) {
    const user = await requireUserWithAvatar(userId);
    if (!user.avatarPublicId) {
      throw new AppError(ErrorMessages.NO_AVATAR, 400);
    }

    await deleteLocalUploadFile(user.avatarPublicId);
    await imageRepository.clearAvatar(userId);

    return { data: null, message: SuccessMessages.AVATAR_DELETED };
  },
};
