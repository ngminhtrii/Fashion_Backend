import fs from "fs/promises";
import path from "path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const cloudinaryMocks = vi.hoisted(() => ({
  config: vi.fn(),
  upload: vi.fn(),
  destroy: vi.fn(),
}));

vi.mock("cloudinary", () => ({
  v2: {
    config: cloudinaryMocks.config,
    uploader: {
      upload: cloudinaryMocks.upload,
      destroy: cloudinaryMocks.destroy,
    },
  },
}));

vi.mock("../../config/env", () => ({
  env: {
    cloudinary: {
      cloudName: "test-cloud",
      apiKey: "test-key",
      apiSecret: "test-secret",
    },
    uploadDir: "test-uploads",
  },
}));

import {
  deleteStoredUpload,
  uploadImageToCloudinary,
} from "./cloudinary-storage";
import { getTemporaryUploadDirectory } from "./upload-temp";

describe("Cloudinary image storage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uploads to the requested folder and removes the temporary file", async () => {
    cloudinaryMocks.upload.mockResolvedValue({
      secure_url: "https://res.cloudinary.com/test/image/upload/products/item.png",
      public_id: "products/item",
    });
    const filePath = path.join(
      getTemporaryUploadDirectory(),
      `test-${Date.now()}.png`,
    );
    await fs.writeFile(filePath, "image");

    const result = await uploadImageToCloudinary(
      { path: filePath },
      "products",
      "summer-item",
    );

    expect(result).toEqual({
      url: "https://res.cloudinary.com/test/image/upload/products/item.png",
      publicId: "products/item",
    });
    expect(cloudinaryMocks.upload).toHaveBeenCalledWith(
      filePath,
      expect.objectContaining({
        public_id: expect.stringMatching(/^products\/summer-item-/),
        resource_type: "image",
        overwrite: false,
      }),
    );
    await expect(fs.access(filePath)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("removes the temporary file when Cloudinary rejects the upload", async () => {
    cloudinaryMocks.upload.mockRejectedValue(new Error("upload failed"));
    const filePath = path.join(
      getTemporaryUploadDirectory(),
      `test-${Date.now()}.png`,
    );
    await fs.writeFile(filePath, "image");

    await expect(
      uploadImageToCloudinary({ path: filePath }, "products", "item"),
    ).rejects.toThrow("upload failed");
    await expect(fs.access(filePath)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("deletes an uploaded asset by Cloudinary public ID", async () => {
    cloudinaryMocks.destroy.mockResolvedValue({ result: "ok" });

    await deleteStoredUpload("products/item");

    expect(cloudinaryMocks.destroy).toHaveBeenCalledWith("products/item", {
      resource_type: "image",
      invalidate: true,
    });
  });
});
