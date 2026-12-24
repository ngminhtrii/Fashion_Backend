import fs from "fs";
import fsPromises from "fs/promises";
import os from "os";
import path from "path";

const temporaryUploadDirectory = path.join(
  os.tmpdir(),
  "fashion-backend-uploads",
);

export const getTemporaryUploadDirectory = (): string => {
  fs.mkdirSync(temporaryUploadDirectory, { recursive: true });
  return temporaryUploadDirectory;
};

export const deleteTemporaryUpload = async (
  filePath: string | undefined,
): Promise<void> => {
  if (!filePath) return;

  const root = path.resolve(getTemporaryUploadDirectory());
  const absolutePath = path.resolve(filePath);
  if (!absolutePath.startsWith(`${root}${path.sep}`)) {
    throw new Error("Temporary upload path is outside the upload directory");
  }

  try {
    await fsPromises.unlink(absolutePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
};
