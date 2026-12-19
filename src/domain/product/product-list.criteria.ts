import { firstQueryString } from "../../common/utils/request";
import { PRODUCT_SORT } from "../../common/constants/product.constants";
import { GetProductsQuery } from "../../types/product.types";

export type NormalizedProductListQuery = {
  categoryId?: string;
  categorySlug?: string;
  brandId?: string;
  searchTerm?: string;
  minPriceVal?: string;
  maxPriceVal?: string;
  stockStatusVal?: string;
  includeInactiveFlag: boolean;
  sortVal?: string;
};

export type ProductFilters = {
  isActive?: boolean;
  categoryId?: string;
  categorySlug?: string;
  brandId?: string;
  searchTerm?: string;
  sortBy?: string;
  requireSellableVariant?: boolean;
};

export const productListCriteria = {
  normalize(query: GetProductsQuery): NormalizedProductListQuery {
    return {
      categoryId: firstQueryString(query.category),
      categorySlug: firstQueryString(query.categorySlug),
      brandId: firstQueryString(query.brand),
      searchTerm: firstQueryString(query.search),
      minPriceVal: firstQueryString(query.minPrice),
      maxPriceVal: firstQueryString(query.maxPrice),
      stockStatusVal: firstQueryString(query.stockStatus),
      includeInactiveFlag: firstQueryString(query.includeInactive) === "true",
      sortVal: firstQueryString(query.sort),
    };
  },

  toWhere(query: NormalizedProductListQuery): ProductFilters {
    const where: ProductFilters = {};

    if (!query.includeInactiveFlag) {
      where.isActive = true;
      where.requireSellableVariant = true;
    }
    if (query.categorySlug) {
      where.categorySlug = query.categorySlug;
    } else if (query.categoryId) {
      where.categoryId = query.categoryId;
    }
    if (query.brandId) where.brandId = query.brandId;
    if (query.searchTerm) where.searchTerm = query.searchTerm;
    where.sortBy = this.toOrderBy(query.sortVal);

    return where;
  },

  toOrderBy(sortVal?: string): string {
    if (sortVal === PRODUCT_SORT.RATING) return "rating";
    if (sortVal === PRODUCT_SORT.BEST_SELLING) return "best_selling";
    return "newest";
  },
};
