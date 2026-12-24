import {
  finalizeStoredUpload,
} from "../common/utils/cloudinary-storage";
import {
  slugifyFilenameBase,
  UPLOAD_FOLDERS,
} from "../common/utils/file-storage";
import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import path from "path";

export const adminUploadService = {
  async uploadBannerImage(file: Express.Multer.File | undefined) {
    if (!file) {
      throw new AppError(ErrorMessages.NO_FILE_UPLOADED, 400);
    }

    const basename = slugifyFilenameBase(
      path.parse(file.originalname).name,
      "banner",
    );
    const uploaded = await finalizeStoredUpload(
      file,
      UPLOAD_FOLDERS.siteBanners,
      basename,
    );

    return {
      data: { url: uploaded.path, publicId: uploaded.filename },
      message: SuccessMessages.BANNER_IMAGE_UPLOADED,
      statusCode: 201,
    };
  },
};
