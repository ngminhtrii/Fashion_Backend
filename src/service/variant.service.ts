import path from "path";
import type { Prisma } from "@prisma/client";
import {
  deleteLocalUploadFile,
  finalizeLocalUploads,
  slugifyFilenameBase,
  UPLOAD_FOLDERS,
} from "../common/utils/file-storage";
import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import type {
  VariantCreateInput,
  VariantUpdateInput,
} from "../dto/variant/variant.schemas";
import { variantRepository } from "../repository/variant.repository";

const parseImageOrdersFromBody = (
  body: unknown,
): Array<{ id: string; displayOrder: number }> => {
  const rawOrders = Array.isArray(body)
    ? body
    : Array.isArray((body as { imageOrders?: unknown })?.imageOrders)
      ? (body as { imageOrders: unknown[] }).imageOrders
      : [];

  return rawOrders
    .map((item: { _id?: string; id?: string; displayOrder?: number }) => ({
      id: item._id || item.id || "",
      displayOrder: Number(item.displayOrder),
    }))
    .filter((item) => item.id && Number.isFinite(item.displayOrder));
};

const buildVariantUpdateData = (
  input: VariantUpdateInput,
): Prisma.VariantUncheckedUpdateInput => ({
  ...(input.colorId !== undefined && { colorId: input.colorId }),
  ...(input.price !== undefined && { price: input.price }),
  ...(input.costPrice !== undefined && { costPrice: input.costPrice }),
  ...(input.percentDiscount !== undefined && {
    percentDiscount: input.percentDiscount,
  }),
});

export const variantService = {
  /**
   * Lấy danh sách biến thể hoạt động
   * @param pagination Pagination
   * @returns Promise<{ data: Variant[]; total: number; message: string }>
   */
  async getVariants(pagination: { skip: number; limit: number }) {
    const [variants, total] = await variantRepository.listActive(
      pagination.skip,
      pagination.limit,
    );
    return { data: variants, total, message: SuccessMessages.LIST_RETRIEVED };
  },

  /**
   * Lấy danh sách biến thể đã xóa
   * @param pagination Pagination
   * @returns Promise<{ data: Variant[]; total: number; message: string }>
   */
  async getDeletedVariants(pagination: { skip: number; limit: number }) {
    const [variants, total] = await variantRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return { data: variants, total, message: SuccessMessages.LIST_RETRIEVED };
  },

  /**
   * Lấy biến thể theo ID
   * @param id ID biến thể
   * @returns Promise<{ data: Variant; message: string }>
   */
  async getVariantById(id: string) {
    const variant = await variantRepository.findActiveById(id);
    if (!variant) throw new AppError(ErrorMessages.VARIANT_NOT_FOUND, 404);
    return { data: variant, message: SuccessMessages.VARIANT_RETRIEVED };
  },

  /**
   * Lấy danh sách biến thể theo sản phẩm
   * @param productId ID sản phẩm
   * @returns Promise<{ data: Variant[]; message: string }>
   */
  async getVariantsByProduct(productId: string) {
    const data = await variantRepository.findByProductId(productId);
    return { data, message: SuccessMessages.VARIANTS_BY_PRODUCT_RETRIEVED };
  },

  /**
   * Tạo biến thể
   * @param input Input
   * @returns Promise<{ data: Variant; message: string; statusCode: number }>
   */
  async createVariant(input: VariantCreateInput) {
    const [product, color] = await Promise.all([
      variantRepository.findActiveProduct(input.productId),
      variantRepository.findActiveColor(input.colorId),
    ]);
    if (!product) throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);
    if (!color) throw new AppError(ErrorMessages.COLOR_NOT_FOUND, 404);

    const variant = await variantRepository.create({
      productId: input.productId,
      colorId: input.colorId,
      price: input.price,
      costPrice: input.costPrice,
      percentDiscount: input.percentDiscount,
      sizes: {
        create: input.sizes.map((s) => ({
          sizeId: s.sizeId,
          quantity: s.quantity,
          sku: s.sku,
        })),
      },
    });

    return {
      data: variant,
      message: SuccessMessages.VARIANT_CREATED,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật biến thể
   * @param id ID biến thể
   * @param input Input
   * @returns Promise<{ data: Variant; message: string }>
   */
  async updateVariant(id: string, input: VariantUpdateInput) {
    const existing = await variantRepository.findActiveByIdPlain(id);
    if (!existing) throw new AppError(ErrorMessages.VARIANT_NOT_FOUND, 404);

    const variant = await variantRepository.runTransaction((tx) =>
      variantRepository.updateInTransaction(
        tx,
        id,
        buildVariantUpdateData(input),
        input.sizes,
      ),
    );

    return { data: variant, message: SuccessMessages.VARIANT_UPDATED };
  },

  /**
   * Xóa biến thể
   * @param id ID biến thể
   * @param deletedById ID người xóa
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteVariant(id: string, deletedById: string) {
    const existing = await variantRepository.findActiveByIdPlain(id);
    if (!existing) throw new AppError(ErrorMessages.VARIANT_NOT_FOUND, 404);

    await variantRepository.softDelete(id, deletedById);
    return { data: null, message: SuccessMessages.VARIANT_DELETED };
  },

  /**
   * Khôi phục biến thể
   * @param id ID biến thể
   * @returns Promise<{ data: Variant; message: string }>
   */
  async restoreVariant(id: string) {
    const existing = await variantRepository.findTrashedById(id);
    if (!existing) throw new AppError(ErrorMessages.VARIANT_NOT_FOUND_TRASH, 404);

    const variant = await variantRepository.restore(id);
    return { data: variant, message: SuccessMessages.VARIANT_RESTORED };
  },

  /**
   * Bật/tắt trạng thái biến thể
   * @param id ID biến thể
   * @param isActive Trạng thái
   * @returns Promise<{ data: Variant; message: string }>
   */
  async toggleVariantStatus(id: string, isActive: boolean) {
    const existing = await variantRepository.findActiveByIdPlain(id);
    if (!existing) throw new AppError(ErrorMessages.VARIANT_NOT_FOUND, 404);

    const variant = await variantRepository.updateStatus(id, isActive);
    return {
      data: variant,
      message: isActive
        ? SuccessMessages.VARIANT_ACTIVATED
        : SuccessMessages.VARIANT_DEACTIVATED,
    };
  },

  /**
   * Tải ảnh biến thể
   * @param id ID biến thể
   * @param files Files
   * @returns Promise<{ data: VariantImage[]; message: string; statusCode: number }>
   */
  async uploadVariantImages(id: string, files?: Express.Multer.File[]) {
    if (!files?.length) {
      throw new AppError(ErrorMessages.NO_FILE_UPLOADED, 400);
    }

    const existing = await variantRepository.findActiveByIdPlain(id);
    if (!existing) throw new AppError(ErrorMessages.VARIANT_NOT_FOUND, 404);

    const finalized = await finalizeLocalUploads(
      files,
      UPLOAD_FOLDERS.variants,
      (index, file) => {
        const base = slugifyFilenameBase(
          path.parse(file.originalname).name,
          "variant-image",
        );
        return `variant-${id.slice(0, 8)}-${base}-${index + 1}`;
      },
    );

    const currentMaxOrder =
      await variantRepository.findMaxImageDisplayOrder(id);
    const startOrder = (currentMaxOrder?.displayOrder ?? -1) + 1;
    const hasExistingMain = await variantRepository.hasMainImage(id);

    await variantRepository.createManyImages(
      finalized.map((f, i) => ({
        variantId: id,
        url: f.path,
        publicId: f.filename,
        isMain: !hasExistingMain && i === 0,
        displayOrder: startOrder + i,
      })),
    );

    const updatedImages = await variantRepository.listImages(id);
    return {
      data: updatedImages,
      message: SuccessMessages.VARIANT_IMAGES_UPLOADED,
      statusCode: 201,
    };
  },

  /**
   * Xóa ảnh biến thể
   * @param variantId ID biến thể
   * @param imageId ID ảnh
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteVariantImage(variantId: string, imageId: string) {
    const image = await variantRepository.findImage(variantId, imageId);
    if (!image) throw new AppError(ErrorMessages.IMAGE_NOT_FOUND, 404);

    await deleteLocalUploadFile(image.publicId);
    await variantRepository.deleteImage(imageId);

    if (image.isMain) {
      const next = await variantRepository.findFirstImage(variantId);
      if (next) await variantRepository.setImageMain(next.id);
    }

    return { data: null, message: SuccessMessages.VARIANT_IMAGE_DELETED };
  },

  /**
   * Đặt ảnh chính biến thể
   * @param variantId ID biến thể
   * @param imageId ID ảnh
   * @returns Promise<{ data: VariantImage[]; message: string }>
   */
  async setVariantMainImage(variantId: string, imageId: string) {
    const existing = await variantRepository.findActiveByIdPlain(variantId);
    if (!existing) throw new AppError(ErrorMessages.VARIANT_NOT_FOUND, 404);

    const image = await variantRepository.findImage(variantId, imageId);
    if (!image) throw new AppError(ErrorMessages.IMAGE_NOT_FOUND, 404);

    await variantRepository.runTransaction(async (tx) => {
      await tx.variantImage.updateMany({
        where: { variantId, isMain: true },
        data: { isMain: false },
      });
      await tx.variantImage.update({
        where: { id: imageId },
        data: { isMain: true },
      });
    });

    const updatedImages = await variantRepository.listImages(variantId);
    return {
      data: updatedImages,
      message: SuccessMessages.VARIANT_MAIN_IMAGE_UPDATED,
    };
  },

  /**
   * Sắp xếp lại ảnh biến thể
   * @param variantId ID biến thể
   * @param body Body
   * @returns Promise<{ data: VariantImage[]; message: string }>
   */
  async reorderVariantImages(variantId: string, body: unknown) {
    const existing = await variantRepository.findActiveByIdPlain(variantId);
    if (!existing) throw new AppError(ErrorMessages.VARIANT_NOT_FOUND, 404);

    const imageOrders = parseImageOrdersFromBody(body);
    if (!imageOrders.length) {
      throw new AppError(ErrorMessages.IMAGE_ORDERS_REQUIRED, 400);
    }

    await variantRepository.reorderImages(variantId, imageOrders);

    const updatedImages = await variantRepository.listImages(variantId);
    return {
      data: updatedImages,
      message: SuccessMessages.VARIANT_IMAGE_ORDER_UPDATED,
    };
  },
};
