export const SLUG_MODEL = {
  BRAND: "brand",
  CATEGORY: "category",
  PRODUCT: "product",
} as const;

export const SLUG_MODELS = [
  SLUG_MODEL.BRAND,
  SLUG_MODEL.CATEGORY,
  SLUG_MODEL.PRODUCT,
] as const;

export type SlugModel = (typeof SLUG_MODELS)[number];
