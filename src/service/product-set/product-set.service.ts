import { productSetAdminService } from "./product-set-admin.service";
import { productSetImageService } from "./product-set-image.service";
import { productSetQueryService } from "./product-set-query.service";

/** Facade — query / admin / images. */
export const productSetService = {
  ...productSetQueryService,
  ...productSetAdminService,
  listImages: productSetImageService.listImages.bind(productSetImageService),
  uploadImages: productSetImageService.uploadImages.bind(productSetImageService),
  deleteUploadImage:
    productSetImageService.deleteUploadImage.bind(productSetImageService),
  updateImageVisibility:
    productSetImageService.updateVisibility.bind(productSetImageService),
  syncImagesFromProducts:
    productSetImageService.syncFromProducts.bind(productSetImageService),
};
