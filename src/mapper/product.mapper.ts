import { ProductSummary } from "../types/product.types";

export const productMapper = {
  withSummary<T>(product: T, summary: ProductSummary): T & ProductSummary {
    return { ...product, ...summary };
  },
};
