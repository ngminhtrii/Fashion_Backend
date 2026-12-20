import { STOCK_STATUS } from "../common/constants/product.constants";
import type { ProductEntity } from "./entities";

/**
 * Get products query
 * @description The query parameters for getting products
 * @returns GetProductsQuery
 */
export type GetProductsQuery = {
  category?: string;
  categorySlug?: string;
  brand?: string;
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  stockStatus?: "in_stock" | "low_stock" | "out_of_stock";
  sort?: "price_asc" | "price_desc" | "newest" | "rating" | "best_selling";
  includeInactive?: "true" | "false";
};

/**
 * Product pagination
 * @description The pagination parameters for getting products
 * @returns ProductPagination
 */
export type ProductPagination = {
  skip: number;
  limit: number;
};

type ProductCategory = {
  id: string;
  name: string;
  slug: string;
  type: string;
};

type ProductBrand = {
  id: string;
  name: string;
  slug: string;
  logoUrl: string | null;
};

type ProductImageItem = {
  id?: string;
  url: string;
  publicId?: string;
  isMain: boolean;
  displayOrder?: number;
};

type VariantSizeItem = {
  size: { id: string; value: number };
  quantity: number;
};

type ProductVariantItem = {
  id: string;
  price: number;
  costPrice: number;
  percentDiscount: number;
  priceFinal: number;
  profit: number;
  isActive: boolean;
  deletedAt: Date | null;
  color: {
    id: string;
    name: string;
    code: string | null;
    colors: string[] | null;
    type: string;
  };
  images: ProductImageItem[];
  sizes: VariantSizeItem[];
};

/**
 * Product list item
 * @description The product list item
 * @returns ProductListItem
 */
export type ProductListItem = ProductEntity & {
  category: ProductCategory;
  brand: ProductBrand;
  images: ProductImageItem[];
  variants: ProductVariantItem[];
};

/**
 * Product detail
 * @description The product detail
 * @returns ProductDetail
 */
export type ProductDetail = ProductListItem;

/**
 * Product stock detail
 * @description The product stock detail
 * @returns ProductStockDetail
 */
export type ProductStockDetail = ProductListItem;

/**
 * Variant for summary
 * @description The variant for summary
 * @returns VariantForSummary
 */
export type VariantForSummary = {
  isActive: boolean;
  deletedAt: Date | null;
  price: number;
  percentDiscount: number;
  color: { id: string; name: string };
  sizes: { size: { id: string }; quantity: number }[];
};

/**
 * Variant summary
 * @description The variant summary
 * @returns VariantSummary
 */
export type VariantSummary = {
  total: number;
  active: number;
  colors: { id: string; name: string }[];
  colorCount: number;
  sizeCount: number;
  priceRange: { min: number; max: number; isSinglePrice: boolean };
  discount: { hasDiscount: boolean; maxPercent: number };
};

/**
 * Product stock status
 * @description The product stock status
 * @returns ProductStockStatus
 */
export type ProductStockStatus =
  (typeof STOCK_STATUS)[keyof typeof STOCK_STATUS];

/**
 * Product summary
 * @description The product summary
 * @returns ProductSummary
 */
export type ProductSummary = {
  variantSummary: VariantSummary;
  totalQuantity: number;
  stockStatus: ProductStockStatus;
};
