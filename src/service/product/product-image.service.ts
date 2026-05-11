import { cloudinary } from "../../config/cloudinary";
import { productRepository } from "../../repository/product.repository";
import { AppError } from "../../exceptions/app-error";

type UploadedProductFile = Express.Multer.File & {
  path: string;
  filename: string;
};

export const productImageService = {
  async uploadProductImages(
    productId: string,
    files?: UploadedProductFile[],
  ): Promise<void> {
    if (!files?.length) throw new AppError("No files uploaded", 400);

    const product = await productRepository.findActiveById(productId);
    if (!product) throw new AppError("Product not found", 404);

    const [currentLastImage, currentMainImage] = await Promise.all([
      productRepository.findLastImageByOrder(productId),
      productRepository.findMainImage(productId),
    ]);

    const startOrder = (currentLastImage?.displayOrder ?? -1) + 1;
    await productRepository.createManyImages(
      files.map((file, index) => ({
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
    if (!product) throw new AppError("Product not found", 404);

    const image = await productRepository.findImageById(productId, imageId);
    if (!image) throw new AppError("Image not found", 404);

    await productRepository.unsetMainImages(productId);
    await productRepository.setMainImage(imageId);
  },

  async reorderProductImages(
    productId: string,
    imageOrders: Array<{ id: string; displayOrder: number }>,
  ): Promise<void> {
    const product = await productRepository.findActiveById(productId);
    if (!product) throw new AppError("Product not found", 404);

    if (!imageOrders.length) throw new AppError("Image orders are required", 400);

    await productRepository.reorderImages(productId, imageOrders);
  },

  async deleteProductImage(productId: string, imageId: string): Promise<void> {
    const image = await productRepository.findImageById(productId, imageId);
    if (!image) return;

    await cloudinary.uploader
      .destroy(image.publicId as string)
      .catch((error) => {
        console.error(error);
      });
    await productRepository.deleteImage(imageId);

    if (!image.isMain) return;

    const nextImage = await productRepository.findNextProductImage(productId);
    if (nextImage) {
      await productRepository.setMainImage(nextImage.id);
    }
  },
};
