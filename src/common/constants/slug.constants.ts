export const SLUG_MODEL = {
  BRAND: "brand",
  CATEGORY: "category",
  PRODUCT: "product",
  PRODUCT_SET: "product_set",
} as const;

export const SLUG_MODELS = [
  SLUG_MODEL.BRAND,
  SLUG_MODEL.CATEGORY,
  SLUG_MODEL.PRODUCT,
  SLUG_MODEL.PRODUCT_SET,
] as const;

export type SlugModel = (typeof SLUG_MODELS)[number];
