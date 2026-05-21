import { STOCK_STATUS } from "../constants/product.constants";
import { ProductListItem } from "../../types/product.types";
import { productStockService } from "../../service/product/product-stock.service";

export type CatalogItemForAi = {
  id: string;
  name: string;
  category: string;
  brand: string;
  rating: number;
  minPrice: number;
  maxPrice: number;
  inStock: boolean;
};

export const toCatalogItems = (
  products: ProductListItem[],
): CatalogItemForAi[] =>
  products.map((p) => {
    const summary = productStockService.computeVariantSummary(p.variants);
    const { min, max } = summary.variantSummary.priceRange;
    return {
      id: p.id,
      name: p.name,
      category: p.category.name,
      brand: p.brand.name,
      rating: p.rating,
      minPrice: min,
      maxPrice: max,
      inStock: summary.stockStatus !== STOCK_STATUS.OUT_OF_STOCK,
    };
  });

export const sortProductsByIdOrder = <T extends { id: string }>(
  products: T[],
  orderedIds: string[],
): T[] => {
  const map = new Map(products.map((p) => [p.id, p]));
  return orderedIds.map((id) => map.get(id)).filter((p): p is T => Boolean(p));
};
