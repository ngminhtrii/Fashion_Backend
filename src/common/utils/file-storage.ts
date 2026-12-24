import fs from "fs";
import fsPromises from "fs/promises";
import path from "path";
import { env } from "../../config/env";
import { createSlug } from "./slug";

export const UPLOAD_FOLDERS = {
  brands: "brands",
  products: "products",
  variants: "variants",
  avatars: "avatars",
  siteBanners: "site-banners",
  productSets: "product-sets",
  deliveryProofs: "delivery-proofs",
  coupons: "coupons",
  reviews: "reviews",
  blogCovers: "blog-covers",
} as const;

export type UploadFolder = (typeof UPLOAD_FOLDERS)[keyof typeof UPLOAD_FOLDERS];

const LOCAL_UPLOAD_KEY_PATTERN =
  /^(brands|products|variants|avatars|site-banners|product-sets|delivery-proofs|coupons|reviews|blog-covers)\/[^/]+$/;

export const IMAGE_ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png", ".webp"]);
export const IMAGE_ALLOWED_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

export const BRAND_LOGO_ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png"]);
export const BRAND_LOGO_ALLOWED_MIME = new Set(["image/jpeg", "image/png"]);
export const BRAND_LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const PRODUCT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const VARIANT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const SITE_BANNER_MAX_BYTES = 5 * 1024 * 1024;
export const PRODUCT_SET_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const COUPON_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const REVIEW_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const BLOG_COVER_MAX_BYTES = 5 * 1024 * 1024;
export const REVIEW_IMAGE_MAX_COUNT = 5;

export const getFileExtension = (originalname: string): string =>
  path.extname(originalname).toLowerCase();

export const isImageExtensionAllowed = (originalname: string): boolean =>
  IMAGE_ALLOWED_EXT.has(getFileExtension(originalname));

export const isBrandLogoExtensionAllowed = (originalname: string): boolean =>
  BRAND_LOGO_ALLOWED_EXT.has(getFileExtension(originalname));

export const isImageMimeTypeAllowed = (mimetype: string): boolean =>
  IMAGE_ALLOWED_MIME.has(mimetype);

export const isBrandLogoMimeTypeAllowed = (mimetype: string): boolean =>
  BRAND_LOGO_ALLOWED_MIME.has(mimetype);

/**
 * Lấy thư mục upload
 * @returns Thư mục upload
 */
export const getUploadRoot = (): string => path.resolve(env.uploadDir);

/**
 * Tạo thư mục upload
 * @param folder - Thư mục
 * @returns Thư mục upload
 */
export const ensureUploadDirectory = (folder: UploadFolder): string => {
  const dir = path.join(getUploadRoot(), folder);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

export const initUploadDirectories = (): void => {
  Object.values(UPLOAD_FOLDERS).forEach((folder) =>
    ensureUploadDirectory(folder),
  );
};

/**
 * Tạo slug từ tên file
 * @param text - Tên file
 * @param fallback - Tên file mặc định
 * @returns Slug từ tên file
 */
export const slugifyFilenameBase = (
  text: string,
  fallback = "upload",
): string => {
  const slug = createSlug(text.trim()) || fallback;
  return slug.slice(0, 60);
};

export type BrandLogoBasenameInput = {
  name?: string;
  slug?: string;
  brandId?: string;
  originalname?: string;
};
/**
 * Giải quyết tên file logo thương hiệu
 * @param name - Tên thương hiệu
 * @param slug - Slug thương hiệu
 * @param brandId - ID thương hiệu
 * @param originalname - Tên file gốc
 * @returns Tên file logo thương hiệu
 */
export const resolveBrandLogoBasename = ({
  name,
  slug,
  brandId,
  originalname,
}: BrandLogoBasenameInput): string => {
  if (typeof name === "string" && name.trim())
    return `${slugifyFilenameBase(name.trim())}-logo`;
  if (slug) return `${slug}-logo`;
  if (brandId) return `brand-${brandId.slice(0, 8)}-logo`;
  if (originalname)
    return `${slugifyFilenameBase(path.parse(originalname).name, "logo")}-logo`;
  return "logo";
};

/**
 * Xóa file vừa upload
 * @param storageKey - Storage key
 * @returns void
 */
export const deleteLocalUploadFile = async (
  storageKey: string | null | undefined,
): Promise<void> => {
  if (!storageKey || !LOCAL_UPLOAD_KEY_PATTERN.test(storageKey)) return;
  const root = getUploadRoot();
  const absolute = path.resolve(root, storageKey);
  if (!absolute.startsWith(`${root}${path.sep}`)) return;
  try {
    await fsPromises.unlink(absolute);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
};

/**
 * Đường dẫn file trên đĩa nếu URL trỏ vào thư mục upload local.
 * Trả về null khi ảnh nằm chỗ khác hoặc file không còn trên đĩa.
 */
export const resolveLocalUploadFile = (
  storedUrl: string | null | undefined,
): string | null => {
  if (!storedUrl) return null;
  let pathname = storedUrl;
  if (/^https?:\/\//i.test(storedUrl)) {
    try {
      pathname = new URL(storedUrl).pathname;
    } catch {
      return null;
    }
  }
  const marker = "/uploads/";
  const markerIndex = pathname.indexOf(marker);
  if (markerIndex < 0) return null;
  let key: string;
  try {
    key = decodeURIComponent(pathname.slice(markerIndex + marker.length));
  } catch {
    return null;
  }
  if (!LOCAL_UPLOAD_KEY_PATTERN.test(key)) return null;
  const root = path.resolve(getUploadRoot());
  const absolute = path.resolve(root, key);
  if (!absolute.startsWith(`${root}${path.sep}`)) return null;
  if (!fs.existsSync(absolute)) return null;
  return absolute;
};
