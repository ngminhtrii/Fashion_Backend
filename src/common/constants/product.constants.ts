/**
 * Low stock threshold
 * @description The threshold for a product to be considered low stock
 * @returns number
 */
export const LOW_STOCK_THRESHOLD = 10;

/**
 * Stock status
 * @description The status of a product's stock
 * @returns { "in_stock" | "low_stock" | "out_of_stock" }
 */
export const STOCK_STATUS = {
  IN_STOCK: "in_stock",
  LOW_STOCK: "low_stock",
  OUT_OF_STOCK: "out_of_stock",
} as const;

/**
 * Product sort
 * @description The sort order of a product
 * @returns { "price_asc" | "newest" | "rating" | "best_selling" }
 */
export const PRODUCT_SORT = {
  PRICE_ASC: "price_asc",
  PRICE_DESC: "price_desc",
  NEWEST: "newest",
  RATING: "rating",
  BEST_SELLING: "best_selling",
} as const;
