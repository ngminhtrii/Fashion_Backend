import path from "path";
import {
  deleteStoredUpload,
  finalizeStoredUploads,
} from "../../common/utils/cloudinary-storage";
import {
  slugifyFilenameBase,
  UPLOAD_FOLDERS,
} from "../../common/utils/file-storage";
import { productRepository } from "../../repository/product.repository";
import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
const finalizeProductFiles = async (
  files: Express.Multer.File[],
  productId: string,
) =>
  finalizeStoredUploads(files, UPLOAD_FOLDERS.products, (index, file) => {
    const base = slugifyFilenameBase(
      path.parse(file.originalname).name,
      "product-image",
    );
    return `product-${productId.slice(0, 8)}-${base}-${index + 1}`;
  });

export const productImageService = {
  async uploadProductImages(
    productId: string,
    files?: Express.Multer.File[],
  ): Promise<void> {
    if (!files?.length) throw new AppError(ErrorMessages.NO_FILE_UPLOADED, 400);

    const product = await productRepository.findActiveById(productId);
    if (!product) throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);

    const finalized = await finalizeProductFiles(files, productId);

    const [currentLastImage, currentMainImage] = await Promise.all([
      productRepository.findLastImageByOrder(productId),
      productRepository.findMainImage(productId),
    ]);

    const startOrder = (currentLastImage?.displayOrder ?? -1) + 1;
    await productRepository.createManyImages(
      finalized.map((file, index) => ({
        productId,
        url: file.path,
        publicId: file.filename,
        isMain: !currentMainImage && index === 0,
        displayOrder: startOrder + index,
      })),
    );
  },

  async setProductMainImage(productId: string, imageId: string): Promise<void> {
    const product = await productRepository.findActiveById(productId);
    if (!product) throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);

    const image = await productRepository.findImageById(productId, imageId);
    if (!image) throw new AppError(ErrorMessages.IMAGE_NOT_FOUND, 404);

    await productRepository.unsetMainImages(productId);
    await productRepository.setMainImage(imageId);
  },

  async reorderProductImages(
    productId: string,
    imageOrders: Array<{ id: string; displayOrder: number }>,
  ): Promise<void> {
    const product = await productRepository.findActiveById(productId);
    if (!product) throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);

    if (!imageOrders.length)
      throw new AppError(ErrorMessages.IMAGE_ORDERS_REQUIRED, 400);

    await productRepository.reorderImages(productId, imageOrders);
  },

  async deleteProductImage(productId: string, imageId: string): Promise<void> {
    const image = await productRepository.findImageById(productId, imageId);
    if (!image) return;

    await deleteStoredUpload(image.publicId as string);
    await productRepository.deleteImage(imageId);

    if (!image.isMain) return;

    const nextImage = await productRepository.findNextProductImage(productId);
    if (nextImage) {
      await productRepository.setMainImage(nextImage.id);
    }
  },
};
