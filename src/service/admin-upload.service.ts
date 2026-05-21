import { AppError } from "../exceptions/app-error";
import { ErrorVi } from "../common/constants/error-messages.vi";
import { SuccessVi } from "../common/constants/success-messages.vi";

type UploadFile =
  | (Express.Multer.File & { path: string; filename: string })
  | undefined;

export const adminUploadService = {
  uploadBannerImage(file: UploadFile) {
    if (!file?.path) {
      throw new AppError(ErrorVi.NO_FILE_UPLOADED, 400);
    }

    return {
      data: { url: file.path, publicId: file.filename },
      message: SuccessVi.BANNER_IMAGE_UPLOADED,
      statusCode: 201,
    };
  },
};
