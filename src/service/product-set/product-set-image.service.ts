import path from "path";
import {
  deleteStoredUpload,
  finalizeStoredUploads,
} from "../../common/utils/cloudinary-storage";
import {
  slugifyFilenameBase,
  UPLOAD_FOLDERS,
} from "../../common/utils/file-storage";
import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
import { SuccessMessages } from "../../common/constants/success-messages.vi";
import {
  filterVisibleImages,
  resolveCoverFromImages,
  toProductSetImageDto,
} from "../../mapper/product-set-image.mapper";
import { productSetRepository } from "../../repository/product-set.repository";
import type { ProductSetImageDto } from "../../types/product-set-image.types";

const loadImageDtos = async (setId: string): Promise<ProductSetImageDto[]> => {
  const rows = await productSetRepository.listImagesBySetId(setId);
  return rows.map(toProductSetImageDto);
};

const refreshCover = async (setId: string): Promise<void> => {
  const images = await loadImageDtos(setId);
  const cover = resolveCoverFromImages(images);
  await productSetRepository.updateCover(setId, cover.url, cover.publicId);
};

export const productSetImageService = {
  async listImages(setId: string, options?: { visibleOnly?: boolean }) {
    const set = await productSetRepository.findActiveById(setId);
    if (!set) throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);

    let images = await loadImageDtos(setId);
    if (options?.visibleOnly) {
      images = filterVisibleImages(images);
    }

    return {
      data: images,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async loadImagesForSet(
    setId: string,
    options?: { visibleOnly?: boolean },
  ): Promise<ProductSetImageDto[]> {
    let images = await loadImageDtos(setId);
    if (options?.visibleOnly) {
      images = filterVisibleImages(images);
    }
    return images;
  },

  /**
   * Đồng bộ ảnh product/variant vào set.
   * - Ảnh mới: product-level mặc định tick nếu is_main; variant mặc định ẩn.
   * - Ảnh đã có: giữ nguyên is_visible.
   * - Product bị gỡ khỏi set: xóa ref.
   */
  async syncLinkedImagesFromProducts(setId: string): Promise<ProductSetImageDto[]> {
    const items = await productSetRepository.listItemsBySetId(setId);
    const productIds = items.map((item) => item.product_id);

    await productSetRepository.deleteOrphanLinkedImages(setId, productIds);

    if (!productIds.length) {
      await refreshCover(setId);
      return loadImageDtos(setId);
    }

    const existing = await productSetRepository.listImagesBySetId(setId);
    const existingProductImageIds = new Set(
      existing
        .filter((row) => row.product_image_id)
        .map((row) => row.product_image_id as string),
    );
    const existingVariantImageIds = new Set(
      existing
        .filter((row) => row.variant_image_id)
        .map((row) => row.variant_image_id as string),
    );

    const [productImages, variantImages] = await Promise.all([
      productSetRepository.listCatalogProductImages(productIds),
      productSetRepository.listCatalogVariantImages(productIds),
    ]);

    for (const img of productImages) {
      if (existingProductImageIds.has(img.id)) continue;
      await productSetRepository.insertImage({
        productSetId: setId,
        sourceType: "product",
        url: img.url,
        publicId: img.publicId,
        productId: img.productId,
        productImageId: img.id,
        variantImageId: null,
        isVisible: Boolean(img.isMain),
        displayOrder: img.displayOrder,
      });
    }

    for (const img of variantImages) {
      if (existingVariantImageIds.has(img.id)) continue;
      await productSetRepository.insertImage({
        productSetId: setId,
        sourceType: "variant",
        url: img.url,
        publicId: img.publicId,
        productId: img.productId,
        productImageId: null,
        variantImageId: img.id,
        isVisible: false,
        displayOrder: img.displayOrder,
      });
    }

    await refreshCover(setId);
    return loadImageDtos(setId);
  },

  async uploadImages(setId: string, files?: Express.Multer.File[]) {
    if (!files?.length) {
      throw new AppError(ErrorMessages.NO_FILE_UPLOADED, 400);
    }

    const set = await productSetRepository.findActiveById(setId);
    if (!set) throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);

    const finalized = await finalizeStoredUploads(
      files,
      UPLOAD_FOLDERS.productSets,
      (index, file) => {
        const base = slugifyFilenameBase(
          path.parse(file.originalname).name,
          "set-image",
        );
        return `set-${setId.slice(0, 8)}-${base}-${index + 1}`;
      },
    );

    const last = await productSetRepository.findLastUploadOrder(setId);
    const startOrder = (last?.display_order ?? -1) + 1;

    for (let i = 0; i < finalized.length; i += 1) {
      const file = finalized[i];
      await productSetRepository.insertImage({
        productSetId: setId,
        sourceType: "upload",
        url: file.path,
        publicId: file.filename,
        productId: null,
        productImageId: null,
        variantImageId: null,
        isVisible: true,
        displayOrder: startOrder + i,
      });
    }

    await refreshCover(setId);
    const images = await loadImageDtos(setId);

    return {
      data: images,
      message: SuccessMessages.PRODUCT_SET_IMAGES_UPLOADED,
      statusCode: 201,
    };
  },

  async deleteUploadImage(setId: string, imageId: string) {
    const set = await productSetRepository.findActiveById(setId);
    if (!set) throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);

    const image = await productSetRepository.findImageById(setId, imageId);
    if (!image) {
      throw new AppError(ErrorMessages.PRODUCT_SET_IMAGE_NOT_FOUND, 404);
    }
    if (image.source_type !== "upload") {
      throw new AppError(ErrorMessages.PRODUCT_SET_IMAGE_NOT_UPLOAD, 400);
    }

    if (image.public_id) {
      await deleteStoredUpload(image.public_id);
    }
    await productSetRepository.deleteImageById(setId, imageId);
    await refreshCover(setId);

    return {
      data: await loadImageDtos(setId),
      message: SuccessMessages.PRODUCT_SET_IMAGE_DELETED,
      statusCode: 200,
    };
  },

  async updateVisibility(
    setId: string,
    items: Array<{ id: string; isVisible: boolean }>,
  ) {
    const set = await productSetRepository.findActiveById(setId);
    if (!set) throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);

    for (const item of items) {
      const updated = await productSetRepository.updateImageVisibility(
        setId,
        item.id,
        item.isVisible,
      );
      if (!updated) {
        throw new AppError(ErrorMessages.PRODUCT_SET_IMAGE_NOT_FOUND, 404);
      }
    }

    await refreshCover(setId);

    return {
      data: await loadImageDtos(setId),
      message: SuccessMessages.PRODUCT_SET_IMAGE_VISIBILITY_UPDATED,
      statusCode: 200,
    };
  },

  async syncFromProducts(setId: string) {
    const set = await productSetRepository.findActiveById(setId);
    if (!set) throw new AppError(ErrorMessages.PRODUCT_SET_NOT_FOUND, 404);

    const images = await this.syncLinkedImagesFromProducts(setId);
    return {
      data: images,
      message: SuccessMessages.PRODUCT_SET_IMAGES_SYNCED,
      statusCode: 200,
    };
  },
};
