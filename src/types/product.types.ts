import { Prisma } from "@prisma/client";
import {
  productDetailInclude,
  productListInclude,
  productStockDetailInclude,
  STOCK_STATUS,
} from "../common/constants/product.constants";

export type GetProductsQuery = {
  category?: string;
  brand?: string;
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  stockStatus?: "in_stock" | "low_stock" | "out_of_stock";
  sort?: "price_asc" | "newest" | "rating";
  includeInactive?: "true" | "false";
};

export type ProductPagination = {
  skip: number;
  limit: number;
};

export type ProductListItem = Prisma.ProductGetPayload<{
  include: typeof productListInclude;
}>;

export type ProductDetail = Prisma.ProductGetPayload<{
  include: typeof productDetailInclude;
}>;

export type ProductStockDetail = Prisma.ProductGetPayload<{
  include: typeof productStockDetailInclude;
}>;

export type VariantForSummary = {
  isActive: boolean;
  deletedAt: Date | null;
  price: Prisma.Decimal;
  percentDiscount: number;
  color: { id: string; name: string };
  sizes: { size: { id: string }; quantity: number }[];
};

export type VariantSummary = {
  total: number;
  active: number;
  colors: { id: string; name: string }[];
  colorCount: number;
  sizeCount: number;
  priceRange: { min: number; max: number; isSinglePrice: boolean };
  discount: { hasDiscount: boolean; maxPercent: number };
};

export type ProductStockStatus =
  (typeof STOCK_STATUS)[keyof typeof STOCK_STATUS];

export type ProductSummary = {
  variantSummary: VariantSummary;
  totalQuantity: number;
  stockStatus: ProductStockStatus;
};
