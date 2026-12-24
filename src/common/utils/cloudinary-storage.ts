import { randomUUID } from "crypto";
import { v2 as cloudinary } from "cloudinary";
import { env } from "../../config/env";
import {
  deleteLocalUploadFile,
  slugifyFilenameBase,
  type UploadFolder,
} from "./file-storage";
import { deleteTemporaryUpload } from "./upload-temp";

export type UploadedImageFields = { url: string; publicId: string };
export type UploadedImageFile = Express.Multer.File & {
  path: string;
  filename: string;
};

const getCloudinaryClient = () => {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
  });
  return cloudinary;
};

export const uploadImageToCloudinary = async (
  file: Pick<Express.Multer.File, "path">,
  folder: UploadFolder,
  basename: string,
): Promise<UploadedImageFields> => {
  const publicId = `${folder}/${slugifyFilenameBase(basename)}-${randomUUID()}`;

  let client: typeof cloudinary;
  let uploaded: { secure_url: string; public_id: string };
  try {
    client = getCloudinaryClient();
    uploaded = await client.uploader.upload(file.path, {
      public_id: publicId,
      resource_type: "image",
      overwrite: false,
    });
  } catch (error) {
    try {
      await deleteTemporaryUpload(file.path);
    } catch (cleanupError) {
      console.error(
        "Could not remove temporary image after upload failure:",
        cleanupError,
      );
    }
    throw error;
  }

  try {
    await deleteTemporaryUpload(file.path);
  } catch (cleanupError) {
    try {
      await client.uploader.destroy(uploaded.public_id, {
        resource_type: "image",
      });
    } catch (deleteError) {
      console.error(
        "Could not remove Cloudinary image after temp cleanup failure:",
        deleteError,
      );
    }
    throw cleanupError;
  }

  if (!uploaded.secure_url || !uploaded.public_id) {
    throw new Error(
      "Cloudinary upload response did not include image URL and public ID.",
    );
  }

  return { url: uploaded.secure_url, publicId: uploaded.public_id };
};

export const finalizeStoredUpload = async (
  file: Express.Multer.File,
  folder: UploadFolder,
  basename: string,
): Promise<UploadedImageFile> => {
  const fields = await uploadImageToCloudinary(file, folder, basename);
  file.path = fields.url;
  file.filename = fields.publicId;
  return file;
};

export const finalizeStoredUploads = async (
  files: Express.Multer.File[],
  folder: UploadFolder,
  basenameFor: (index: number, file: Express.Multer.File) => string,
): Promise<UploadedImageFile[]> => {
  const uploaded: UploadedImageFile[] = [];
  try {
    for (let index = 0; index < files.length; index += 1) {
      uploaded.push(
        await finalizeStoredUpload(
          files[index],
          folder,
          basenameFor(index, files[index]),
        ),
      );
    }
  } catch (error) {
    const cleanupResults = await Promise.allSettled(
      uploaded.map((file) => deleteStoredUpload(file.filename)),
    );
    cleanupResults
      .filter((result) => result.status === "rejected")
      .forEach((result) =>
        console.error(
          "Could not clean up a partially uploaded image:",
          result.reason,
        ),
      );
    throw error;
  }
  return uploaded;
};

export const finalizeBrandLogoUpload = async (
  file: Express.Multer.File,
  basename: string,
): Promise<{ logoUrl: string; logoPublicId: string }> => {
  const uploaded = await finalizeStoredUpload(file, "brands", basename);
  return { logoUrl: uploaded.path, logoPublicId: uploaded.filename };
};

export const deleteStoredUpload = async (
  publicId: string | null | undefined,
): Promise<void> => {
  if (!publicId) return;

  if (
    /^(brands|products|variants|avatars|site-banners|product-sets|delivery-proofs|coupons|reviews|blog-covers)\/[^/]+\.[^/]+$/i.test(
      publicId,
    )
  ) {
    await deleteLocalUploadFile(publicId);
    return;
  }

  const result = await getCloudinaryClient().uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });
  if (result.result !== "ok" && result.result !== "not found") {
    throw new Error(`Cloudinary could not delete image "${publicId}".`);
  }
};

export const deleteUploadedFile = async (
  file?: Express.Multer.File | null,
): Promise<void> => {
  if (!file?.filename) return;

  if (/^https?:\/\//i.test(file.path)) {
    await deleteStoredUpload(file.filename);
    return;
  }

  await deleteTemporaryUpload(file.path);
};
