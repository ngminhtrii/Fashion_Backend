import { randomUUID } from "crypto";
import type { Request, RequestHandler, Response } from "express";
import multer from "multer";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import {
  AVATAR_MAX_BYTES,
  BLOG_COVER_MAX_BYTES,
  BRAND_LOGO_MAX_BYTES,
  getFileExtension,
  isBrandLogoExtensionAllowed,
  isBrandLogoMimeTypeAllowed,
  isImageExtensionAllowed,
  isImageMimeTypeAllowed,
  PRODUCT_IMAGE_MAX_BYTES,
  COUPON_IMAGE_MAX_BYTES,
  PRODUCT_SET_IMAGE_MAX_BYTES,
  REVIEW_IMAGE_MAX_BYTES,
  REVIEW_IMAGE_MAX_COUNT,
  SITE_BANNER_MAX_BYTES,
  VARIANT_IMAGE_MAX_BYTES,
} from "../common/utils/file-storage";
import {
  deleteTemporaryUpload,
  getTemporaryUploadDirectory,
} from "../common/utils/upload-temp";

const createImageFileFilter =
  (
    allowExt: (name: string) => boolean,
    allowMime: (mime: string) => boolean,
    errorMessage: string,
  ): multer.Options["fileFilter"] =>
  (_req, file, cb) => {
    if (allowMime(file.mimetype) && allowExt(file.originalname)) {
      cb(null, true);
      return;
    }
    cb(new Error(errorMessage));
  };

const imageFileFilter = createImageFileFilter(
  isImageExtensionAllowed,
  isImageMimeTypeAllowed,
  ErrorMessages.UPLOAD_IMAGE_INVALID_TYPE,
);

const brandLogoFileFilter = createImageFileFilter(
  isBrandLogoExtensionAllowed,
  isBrandLogoMimeTypeAllowed,
  ErrorMessages.BRAND_LOGO_INVALID_TYPE,
);

const diskStorageFor = () =>
  multer.diskStorage({
    destination: (_req, _file, cb) =>
      cb(null, getTemporaryUploadDirectory()),
    filename: (_req, file, cb) => {
      const ext = getFileExtension(file.originalname);
      cb(null, `tmp-${randomUUID()}${ext}`);
    },
  });

const registerTemporaryFileCleanup = (req: Request, res: Response): void => {
  const files: Express.Multer.File[] = [];
  if (req.file) files.push(req.file);
  if (Array.isArray(req.files)) {
    files.push(...req.files);
  } else if (req.files) {
    Object.values(req.files).forEach((fieldFiles) => files.push(...fieldFiles));
  }
  const temporaryPaths = files.map((file) => file.path);

  let started = false;
  const cleanup = (): void => {
    if (started) return;
    started = true;
    void Promise.all(
      temporaryPaths.map(async (filePath) => {
        try {
          await deleteTemporaryUpload(filePath);
        } catch (error) {
          console.error("Could not remove a temporary image upload:", error);
        }
      }),
    );
  };
  res.once("finish", cleanup);
  res.once("close", cleanup);
};

const withTemporaryFileCleanup = (
  middleware: RequestHandler,
): RequestHandler =>
  (req, res, next) =>
    middleware(req, res, (error) => {
      registerTemporaryFileCleanup(req, res);
      next(error);
    });

const createImageUpload = (
  options: multer.Options,
): {
  single: (fieldName: string) => RequestHandler;
  array: (fieldName: string, maxCount?: number) => RequestHandler;
} => {
  const upload = multer({ ...options, storage: diskStorageFor() });
  return {
    single: (fieldName) => withTemporaryFileCleanup(upload.single(fieldName)),
    array: (fieldName, maxCount) =>
      withTemporaryFileCleanup(upload.array(fieldName, maxCount)),
  };
};

export const uploadBrandLogo = createImageUpload({
  limits: { fileSize: BRAND_LOGO_MAX_BYTES, files: 1 },
  fileFilter: brandLogoFileFilter,
});

export const uploadAvatar = createImageUpload({
  limits: { fileSize: AVATAR_MAX_BYTES, files: 1 },
  fileFilter: imageFileFilter,
});

export const uploadProductImportFile = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (file.originalname.toLowerCase().endsWith(".xlsx")) {
      cb(null, true);
      return;
    }
    cb(new Error(ErrorMessages.PRODUCT_IMPORT_INVALID_FILE));
  },
});

export const uploadProductImages = createImageUpload({
  limits: { fileSize: PRODUCT_IMAGE_MAX_BYTES },
  fileFilter: imageFileFilter,
});

export const uploadVariantImages = createImageUpload({
  limits: { fileSize: VARIANT_IMAGE_MAX_BYTES },
  fileFilter: imageFileFilter,
});

export const uploadSiteBanner = createImageUpload({
  limits: { fileSize: SITE_BANNER_MAX_BYTES, files: 1 },
  fileFilter: imageFileFilter,
});

export const uploadProductSetImages = createImageUpload({
  limits: { fileSize: PRODUCT_SET_IMAGE_MAX_BYTES },
  fileFilter: imageFileFilter,
});

export const uploadDeliveryProof = createImageUpload({
  limits: { fileSize: PRODUCT_IMAGE_MAX_BYTES, files: 1 },
  fileFilter: imageFileFilter,
});

export const uploadCouponImage = createImageUpload({
  limits: { fileSize: COUPON_IMAGE_MAX_BYTES, files: 1 },
  fileFilter: imageFileFilter,
});

export const uploadBlogCoverImage = createImageUpload({
  limits: { fileSize: BLOG_COVER_MAX_BYTES, files: 1 },
  fileFilter: imageFileFilter,
});

export const uploadReviewImages = createImageUpload({
  limits: { fileSize: REVIEW_IMAGE_MAX_BYTES, files: REVIEW_IMAGE_MAX_COUNT },
  fileFilter: imageFileFilter,
});
