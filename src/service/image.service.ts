import {
  deleteStoredUpload,
  deleteUploadedFile,
  finalizeStoredUpload,
} from "../common/utils/cloudinary-storage";
import { UPLOAD_FOLDERS } from "../common/utils/file-storage";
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
    const uploaded = await finalizeStoredUpload(
      file,
      UPLOAD_FOLDERS.avatars,
      `user-${userId.slice(0, 8)}-avatar`,
    );

    try {
      await imageRepository.updateAvatar(
        userId,
        uploaded.path,
        uploaded.filename,
      );
    } catch (err) {
      try {
        await deleteUploadedFile(uploaded);
      } catch (cleanupError) {
        console.error(
          "Could not remove the new avatar after update failure:",
          cleanupError,
        );
      }
      throw err;
    }

    if (user.avatarPublicId) {
      try {
        await deleteStoredUpload(user.avatarPublicId);
      } catch (error) {
        console.error("Could not remove the replaced avatar:", error);
      }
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

    await imageRepository.clearAvatar(userId);
    try {
      await deleteStoredUpload(user.avatarPublicId);
    } catch (error) {
      console.error("Could not remove the deleted avatar:", error);
    }

    return { data: null, message: SuccessMessages.AVATAR_DELETED };
  },
};
