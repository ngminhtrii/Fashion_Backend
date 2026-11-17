export type ProductSetImageSourceType = "upload" | "product" | "variant";

export type ProductSetImageRecord = {
  product_set_image_id: string;
  product_set_id: string;
  source_type: ProductSetImageSourceType;
  url: string | null;
  public_id: string | null;
  product_id: string | null;
  product_image_id: string | null;
  variant_image_id: string | null;
  is_visible: boolean;
  display_order: number;
  created_at: Date;
};

export type CatalogProductImageRow = {
  id: string;
  productId: string;
  url: string;
  publicId: string;
  isMain: boolean;
  displayOrder: number;
};

export type CatalogVariantImageRow = {
  id: string;
  productId: string;
  variantId: string;
  url: string;
  publicId: string;
  isMain: boolean;
  displayOrder: number;
};

export type ProductSetImageDto = {
  id: string;
  sourceType: ProductSetImageSourceType;
  url: string;
  publicId: string | null;
  productId: string | null;
  productImageId: string | null;
  variantImageId: string | null;
  isVisible: boolean;
  displayOrder: number;
};
