import fs from "fs";
import fsPromises from "fs/promises";
import path from "path";
import { env } from "../../config/env";
import { createSlug } from "./slug";

export const UPLOAD_FOLDERS = { brands: "brands" } as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[keyof typeof UPLOAD_FOLDERS];

const LOCAL_UPLOAD_KEY_PATTERN =
  /^(brands|products|variants|avatars|site-banners)\/[^/]+$/;

export const BRAND_LOGO_ALLOWED_EXT = new Set([".jpg", ".jpeg", ".png"]);
export const BRAND_LOGO_MAX_BYTES = 2 * 1024 * 1024;

/**
 * lấy phần mở rộng file
 * @param originalname - tên file gốc
 * @returns phần mở rộng file
 */
export const getBrandLogoExtension = (originalname: string): string =>
  path.extname(originalname).toLowerCase();

/**
 * kiểm tra phần mở rộng file có hợp lệ không
 * @param originalname - tên file gốc
 * @returns boolean
 */
export const isBrandLogoExtensionAllowed = (originalname: string): boolean =>
  BRAND_LOGO_ALLOWED_EXT.has(getBrandLogoExtension(originalname));

/**
 * lấy đường dẫn thư mục đích
 * @returns đường dẫn thư mục đích
 */
export const getUploadRoot = (): string => path.resolve(env.uploadDir);

/**
 * tạo thư mục đích nếu không tồn tại
 * @param folder - thư mục đích
 * @returns đường dẫn thư mục đích
 */
export const ensureUploadDirectory = (folder: UploadFolder): string => {
  const dir = path.join(getUploadRoot(), folder);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

/**
 * tạo tất cả các thư mục đích
 * @returns void
 */
export const initUploadDirectories = (): void => {
  Object.values(UPLOAD_FOLDERS).forEach((folder) =>
    ensureUploadDirectory(folder),
  );
};

/**
 * tạo slug từ tên file gốc
 * @param text - tên file gốc
 * @param fallback - tên file fallback
 * @returns slug từ tên file gốc
 */
export const slugifyFilenameBase = (
  text: string,
  fallback = "upload",
): string => {
  const slug = createSlug(text.trim()) || fallback;
  return slug.slice(0, 60);
};

/**
 * tạo tên file duy nhất trong thư mục đích
 * @param directory - thư mục đích
 * @param base - tên file
 * @param ext - phần mở rộng
 * @returns tên file duy nhất trong thư mục đích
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

/**
 * ánh xạ file được tải lên thành url và storage key
 * @param file - file
 * @returns { url: string; storageKey: string }
 */
export const buildBrandLogoFields = (file: Express.Multer.File) => {
  const logoPublicId = `${UPLOAD_FOLDERS.brands}/${file.filename}`;
  const base = env.apiPublicUrl.replace(/\/$/, "");
  return { logoUrl: `${base}/uploads/${logoPublicId}`, logoPublicId };
};

/**
 * xóa file từ thư mục đích
 * @param storageKey - tên file
 * @returns Promise<void>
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
