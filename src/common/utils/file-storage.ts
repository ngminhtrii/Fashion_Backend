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

/**
 * Chọn tên file duy nhất
 * @param directory - Thư mục
 * @param base - Tên file
 * @param ext - Phần mở rộng
 * @returns Tên file duy nhất
 */
export const pickUniqueFilename = (
  directory: string,
  base: string,
  ext: string,
): string => {
  const safeExt = ext.startsWith(".") ? ext : `.${ext}`;
  let name = `${base}${safeExt}`;
  let n = 1;
  while (fs.existsSync(path.join(directory, name))) {
    name = `${base}-${n}${safeExt}`;
    n += 1;
  }
  return name;
};

export type LocalUploadFields = { url: string; publicId: string };

/**
 * Xây dựng trường logo thương hiệu
 * @param folder - Thư mục
 * @param filename - Tên file
 * @returns Trường logo thương hiệu
 */
export const buildLocalUploadFields = (
  folder: UploadFolder,
  filename: string,
): LocalUploadFields => {
  const publicId = `${folder}/${filename}`;
  const base = env.apiPublicUrl.replace(/\/$/, "");
  return { url: `${base}/uploads/${publicId}`, publicId };
};

/**
 * Đổi tên file tạm multer sang tên cuối và trả về url / publicId (storage key)
 * @param file - File
 * @param folder - Thư mục
 * @param basename - Tên file
 * @returns Trường logo thương hiệu
 */
export const finalizeLocalUpload = async (
  file: Express.Multer.File,
  folder: UploadFolder,
  basename: string,
): Promise<LocalUploadFields> => {
  const dir = ensureUploadDirectory(folder);
  const ext = getFileExtension(file.originalname);
  const finalName = pickUniqueFilename(dir, basename, ext);
  const currentPath = path.join(dir, file.filename);
  const finalPath = path.join(dir, finalName);
  if (file.filename !== finalName) {
    await fsPromises.rename(currentPath, finalPath);
    file.filename = finalName;
  }
  return buildLocalUploadFields(folder, file.filename);
};

/**
 * Áp dụng trường logo thương hiệu vào file
 * @param file - File
 * @param fields - Trường logo thương hiệu
 * @returns File đã áp dụng trường logo thương hiệu
 */
export const applyLocalUploadFieldsToFile = (
  file: Express.Multer.File,
  fields: LocalUploadFields,
): Express.Multer.File & { path: string; filename: string } => {
  Object.assign(file, { path: fields.url, filename: fields.publicId });
  return file as Express.Multer.File & { path: string; filename: string };
};

/**
 * Kết thúc upload nhiều file
 * @param files - Các file
 * @param folder - Thư mục
 * @param basenameFor - Hàm xử lý tên file
 * @returns Các file đã kết thúc upload
 */
export const finalizeLocalUploads = async (
  files: Express.Multer.File[],
  folder: UploadFolder,
  basenameFor: (index: number, file: Express.Multer.File) => string,
): Promise<Array<Express.Multer.File & { path: string; filename: string }>> => {
  const results: Array<
    Express.Multer.File & { path: string; filename: string }
  > = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const fields = await finalizeLocalUpload(
      file,
      folder,
      basenameFor(i, file),
    );
    results.push(applyLocalUploadFieldsToFile(file, fields));
  }
  return results;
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
 * Kết thúc upload logo thương hiệu
 * @param file - File logo
 * @param basename - Tên file logo
 * @returns Trường logo thương hiệu
 */
export const finalizeBrandLogoUpload = async (
  file: Express.Multer.File,
  basename: string,
): Promise<{ logoUrl: string; logoPublicId: string }> => {
  const { url, publicId } = await finalizeLocalUpload(
    file,
    UPLOAD_FOLDERS.brands,
    basename,
  );
  return { logoUrl: url, logoPublicId: publicId };
};

/**
 * Xóa file vừa upload
 * @param file - File
 * @param folder - Thư mục
 * @returns void
 */
export const deleteUploadedFile = async (
  file?: Express.Multer.File | null,
  folder?: UploadFolder,
): Promise<void> => {
  if (!file?.filename) return;
  const key = file.filename.includes("/")
    ? file.filename
    : folder
      ? `${folder}/${file.filename}`
      : file.filename;
  await deleteLocalUploadFile(key);
};

/**
 * Xóa file logo thương hiệu
 * @param file - File logo
 * @returns void
 */
export const deleteUploadedBrandLogoFile = (
  file?: Express.Multer.File | null,
): Promise<void> => deleteUploadedFile(file, UPLOAD_FOLDERS.brands);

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
  await fsPromises.unlink(absolute).catch(() => undefined);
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
