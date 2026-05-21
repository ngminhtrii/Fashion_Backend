import { cloudinary } from "../../config/cloudinary";
import { productRepository } from "../../repository/product.repository";
import { AppError } from "../../exceptions/app-error";
import { ErrorVi } from "../../common/constants/error-messages.vi";

type UploadedProductFile = Express.Multer.File & {
  path: string;
  filename: string;
};

export const productImageService = {
  /**
   * Tải ảnh sản phẩm
   * @param productId ID sản phẩm
   * @param files Files
   * @returns Promise<void>
   */
  async uploadProductImages(
    productId: string,
    files?: UploadedProductFile[],
  ): Promise<void> {
    if (!files?.length) throw new AppError(ErrorVi.NO_FILE_UPLOADED, 400);

    const product = await productRepository.findActiveById(productId);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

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

  /**
   * Đặt ảnh chính sản phẩm
   * @param productId ID sản phẩm
   * @param imageId ID ảnh
   * @returns Promise<void>
   */
  async setProductMainImage(productId: string, imageId: string): Promise<void> {
    const product = await productRepository.findActiveById(productId);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    const image = await productRepository.findImageById(productId, imageId);
    if (!image) throw new AppError(ErrorVi.IMAGE_NOT_FOUND, 404);

    await productRepository.unsetMainImages(productId);
    await productRepository.setMainImage(imageId);
  },

  /**
   * Sắp xếp lại ảnh sản phẩm
   * @param productId ID sản phẩm
   * @param imageOrders Danh sách thứ tự ảnh
   * @returns Promise<void>
   */
  async reorderProductImages(
    productId: string,
    imageOrders: Array<{ id: string; displayOrder: number }>,
  ): Promise<void> {
    const product = await productRepository.findActiveById(productId);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    if (!imageOrders.length)
      throw new AppError(ErrorVi.IMAGE_ORDERS_REQUIRED, 400);

    await productRepository.reorderImages(productId, imageOrders);
  },

  /**
   * Xóa ảnh sản phẩm
   * @param productId ID sản phẩm
   * @param imageId ID ảnh
   * @returns Promise<void>
   */
  async deleteProductImage(productId: string, imageId: string): Promise<void> {
    const image = await productRepository.findImageById(productId, imageId);
    if (!image) return;

    await cloudinary.uploader.destroy(image.publicId as string).catch(() => {});
    await productRepository.deleteImage(imageId);

    if (!image.isMain) return;

    const nextImage = await productRepository.findNextProductImage(productId);
    if (nextImage) {
      await productRepository.setMainImage(nextImage.id);
    }
  },
};
