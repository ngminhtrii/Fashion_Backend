import { productListCriteria } from "../../domain/product/product-list.criteria";
import { PRODUCT_SORT } from "../../common/constants/product.constants";
import { SuccessMessages } from "../../common/constants/success-messages.vi";
import { productMapper } from "../../mapper/product.mapper";
import { productRepository } from "../../repository/product.repository";
import { productStockService } from "./product-stock.service";
import { GetProductsQuery, ProductPagination } from "../../types/product.types";

const PRICE_SORT_FETCH_CAP = 2000;

export const productListService = {
  /**
   * Lấy danh sách sản phẩm
   * @param query Thông tin query
   * @param pagination Thông tin pagination
   * @returns Danh sách sản phẩm
   */
  async getProducts(query: GetProductsQuery, pagination: ProductPagination) {
    const normalizedQuery = productListCriteria.normalize(query);
    const where = productListCriteria.toWhere(normalizedQuery);
    const orderBy = productListCriteria.toOrderBy(normalizedQuery.sortVal);

    const isPriceSort =
      normalizedQuery.sortVal === PRODUCT_SORT.PRICE_ASC ||
      normalizedQuery.sortVal === PRODUCT_SORT.PRICE_DESC;

    const listPagination = isPriceSort
      ? { skip: 0, limit: PRICE_SORT_FETCH_CAP }
      : pagination;

    const [products, total] = await productRepository.findMany(
      where,
      listPagination,
      orderBy,
    );

    let result = products.map((product) =>
      productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
    );

    if (normalizedQuery.minPriceVal || normalizedQuery.maxPriceVal) {
      result = result.filter((product) => {
        const { min, max } = product.variantSummary.priceRange;
        if (
          normalizedQuery.minPriceVal &&
          max < Number(normalizedQuery.minPriceVal)
        )
          return false;
        if (
          normalizedQuery.maxPriceVal &&
          min > Number(normalizedQuery.maxPriceVal)
        )
          return false;
        return true;
      });
    }

    if (normalizedQuery.stockStatusVal) {
      result = result.filter(
        (product) => product.stockStatus === normalizedQuery.stockStatusVal,
      );
    }

    if (isPriceSort) {
      const dir = normalizedQuery.sortVal === PRODUCT_SORT.PRICE_ASC ? 1 : -1;
      result.sort((a, b) => {
        const minA = a.variantSummary?.priceRange?.min ?? 0;
        const minB = b.variantSummary?.priceRange?.min ?? 0;
        return (minA - minB) * dir;
      });
      const filteredTotal = result.length;
      result = result.slice(
        pagination.skip,
        pagination.skip + pagination.limit,
      );
      return {
        data: result,
        total: filteredTotal,
        message: SuccessMessages.LIST_RETRIEVED,
      };
    }

    return { data: result, total, message: SuccessMessages.LIST_RETRIEVED };
  },

  /**
   * Lấy danh sách sản phẩm đã xóa
   * @param pagination Thông tin pagination
   * @returns Danh sách sản phẩm đã xóa
   */
  async getDeletedProducts(pagination: ProductPagination) {
    const [products, total] = await productRepository.findDeleted(pagination);
    return { data: products, total, message: SuccessMessages.LIST_RETRIEVED };
  },
};
