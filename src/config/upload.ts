import path from "path";
import { Request } from "express";
import multer from "multer";
import { ErrorVi } from "../common/constants/error-messages.vi";
import {
  BRAND_LOGO_MAX_BYTES,
  ensureUploadDirectory,
  getBrandLogoExtension,
  isBrandLogoExtensionAllowed,
  pickUniqueFilename,
  slugifyFilenameBase,
  UPLOAD_FOLDERS,
} from "../common/utils/file-storage";
import { brandRepository } from "../repository/brand.repository";

const brandLogoFileFilter: multer.Options["fileFilter"] = (_req, file, cb) => {
  if (isBrandLogoExtensionAllowed(file.originalname)) cb(null, true);
  else cb(new Error(ErrorVi.BRAND_LOGO_INVALID_TYPE));
};

const fallbackBrandLogoBasename = (originalname: string): string =>
  slugifyFilenameBase(path.parse(originalname).name, "logo");

const resolveBrandLogoBasename = async (
  req: Request,
  originalname: string,
) => {
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  if (name) return `${slugifyFilenameBase(name)}-logo`;

  const id = req.params?.id;
  if (typeof id === "string" && id) {
    const brand = await brandRepository.findActiveById(id);
    return brand ? `${brand.slug}-logo` : `brand-${id.slice(0, 8)}-logo`;
  }

  return `${fallbackBrandLogoBasename(originalname)}-logo`;
};

const getBrandLogoUploadDir = () => ensureUploadDirectory(UPLOAD_FOLDERS.brands);

export const uploadBrandLogo = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, getBrandLogoUploadDir()),
    filename: async (req, file, cb) => {
      try {
        const dir = getBrandLogoUploadDir();
        cb(
          null,
          pickUniqueFilename(
            dir,
            await resolveBrandLogoBasename(req, file.originalname),
            getBrandLogoExtension(file.originalname),
          ),
        );
      } catch (err) {
        cb(err as Error, "");
      }
    },
  }),
  limits: { fileSize: BRAND_LOGO_MAX_BYTES, files: 1 },
  fileFilter: brandLogoFileFilter,
});
