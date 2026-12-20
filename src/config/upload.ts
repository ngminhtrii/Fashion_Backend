import { randomUUID } from "crypto";
import multer from "multer";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import {
  AVATAR_MAX_BYTES,
  BLOG_COVER_MAX_BYTES,
  BRAND_LOGO_MAX_BYTES,
  ensureUploadDirectory,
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
  UPLOAD_FOLDERS,
  VARIANT_IMAGE_MAX_BYTES,
  type UploadFolder,
} from "../common/utils/file-storage";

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

const diskStorageFor = (folder: UploadFolder) =>
  multer.diskStorage({
    destination: (_req, _file, cb) =>
      cb(null, ensureUploadDirectory(folder)),
    filename: (_req, file, cb) => {
      const ext = getFileExtension(file.originalname);
      cb(null, `tmp-${randomUUID()}${ext}`);
    },
  });

export const uploadBrandLogo = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.brands),
  limits: { fileSize: BRAND_LOGO_MAX_BYTES, files: 1 },
  fileFilter: brandLogoFileFilter,
});

export const uploadAvatar = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.avatars),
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

export const uploadProductImages = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.products),
  limits: { fileSize: PRODUCT_IMAGE_MAX_BYTES },
  fileFilter: imageFileFilter,
});

export const uploadVariantImages = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.variants),
  limits: { fileSize: VARIANT_IMAGE_MAX_BYTES },
  fileFilter: imageFileFilter,
});

export const uploadSiteBanner = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.siteBanners),
  limits: { fileSize: SITE_BANNER_MAX_BYTES, files: 1 },
  fileFilter: imageFileFilter,
});

export const uploadProductSetImages = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.productSets),
  limits: { fileSize: PRODUCT_SET_IMAGE_MAX_BYTES },
  fileFilter: imageFileFilter,
});

export const uploadDeliveryProof = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.deliveryProofs),
  limits: { fileSize: PRODUCT_IMAGE_MAX_BYTES, files: 1 },
  fileFilter: imageFileFilter,
});

export const uploadCouponImage = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.coupons),
  limits: { fileSize: COUPON_IMAGE_MAX_BYTES, files: 1 },
  fileFilter: imageFileFilter,
});

export const uploadBlogCoverImage = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.blogCovers),
  limits: { fileSize: BLOG_COVER_MAX_BYTES, files: 1 },
  fileFilter: imageFileFilter,
});

export const uploadReviewImages = multer({
  storage: diskStorageFor(UPLOAD_FOLDERS.reviews),
  limits: { fileSize: REVIEW_IMAGE_MAX_BYTES, files: REVIEW_IMAGE_MAX_COUNT },
  fileFilter: imageFileFilter,
});
