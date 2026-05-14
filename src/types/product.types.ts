import { Prisma } from "@prisma/client";
import { STOCK_STATUS } from "../common/constants/product.constants";
import {
  PRODUCT_DETAIL_INCLUDE,
  PRODUCT_LIST_INCLUDE,
  PRODUCT_STOCK_DETAIL_INCLUDE,
} from "../common/constants/product.prisma";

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
  sort?: "price_asc" | "price_desc" | "newest" | "rating";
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

/**
 * Product list item
 * @description The product list item
 * @returns ProductListItem
 */
export type ProductListItem = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_LIST_INCLUDE;
}>;

/**
 * Product detail
 * @description The product detail
 * @returns ProductDetail
 */
export type ProductDetail = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_DETAIL_INCLUDE;
}>;

/**
 * Product stock detail
 * @description The product stock detail
 * @returns ProductStockDetail
 */
export type ProductStockDetail = Prisma.ProductGetPayload<{
  include: typeof PRODUCT_STOCK_DETAIL_INCLUDE;
}>;

/**
 * Variant for summary
 * @description The variant for summary
 * @returns VariantForSummary
 */
export type VariantForSummary = {
  isActive: boolean;
  deletedAt: Date | null;
  price: Prisma.Decimal;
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
