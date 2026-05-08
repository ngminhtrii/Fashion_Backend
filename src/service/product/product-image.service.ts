import { cloudinary } from "../../config/cloudinary";
import { productRepository } from "../../repository/product.repository";

export const productImageService = {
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
