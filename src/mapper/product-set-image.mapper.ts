import type {
  ProductSetImageDto,
  ProductSetImageRecord,
} from "../types/product-set-image.types";

export const toProductSetImageDto = (
  row: ProductSetImageRecord,
): ProductSetImageDto => ({
  id: row.product_set_image_id,
  sourceType: row.source_type,
  url: row.url ?? "",
  publicId: row.public_id,
  productId: row.product_id,
  productImageId: row.product_image_id,
  variantImageId: row.variant_image_id,
  isVisible: row.is_visible,
  displayOrder: row.display_order,
});

/** Upload trước, sau đó ảnh product/variant — đã sort sẵn từ SQL. */
export const filterVisibleImages = (
  images: ProductSetImageDto[],
): ProductSetImageDto[] => images.filter((img) => img.isVisible);

export const resolveCoverFromImages = (
  images: ProductSetImageDto[],
): { url: string | null; publicId: string | null } => {
  const visible = filterVisibleImages(images);
  const firstUpload = visible.find((img) => img.sourceType === "upload");
  if (firstUpload) {
    return { url: firstUpload.url, publicId: firstUpload.publicId };
  }
  const firstLinked = visible[0];
  if (firstLinked) {
    return { url: firstLinked.url, publicId: firstLinked.publicId };
  }
  return { url: null, publicId: null };
};
