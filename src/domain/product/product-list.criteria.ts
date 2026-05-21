import { Prisma } from "@prisma/client";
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

  toWhere(query: NormalizedProductListQuery): Prisma.ProductWhereInput {
    const where: Prisma.ProductWhereInput = { deletedAt: null };

    if (!query.includeInactiveFlag) where.isActive = true;
    if (query.categorySlug) {
      where.category = {
        slug: query.categorySlug,
        deletedAt: null,
        ...(!query.includeInactiveFlag ? { isActive: true } : {}),
      };
    } else if (query.categoryId) {
      where.categoryId = query.categoryId;
    }
    if (query.brandId) where.brandId = query.brandId;
    if (query.searchTerm) {
      where.OR = [
        { name: { contains: query.searchTerm, mode: "insensitive" } },
        { description: { contains: query.searchTerm, mode: "insensitive" } },
      ];
    }

    return where;
  },

  toOrderBy(sortVal?: string): Prisma.ProductOrderByWithRelationInput {
    if (
      sortVal === PRODUCT_SORT.PRICE_ASC ||
      sortVal === PRODUCT_SORT.PRICE_DESC
    ) {
      return { createdAt: "desc" };
    }
    if (sortVal === PRODUCT_SORT.NEWEST) return { createdAt: "desc" };
    if (sortVal === PRODUCT_SORT.RATING) return { rating: "desc" };
    return { createdAt: "desc" };
  },
};
