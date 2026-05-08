import {
  LOW_STOCK_THRESHOLD,
  STOCK_STATUS,
} from "../../common/constants/product.constants";
import { ProductSummary, VariantForSummary } from "../../types/product.types";

export const productStockService = {
  computeVariantSummary(variants: VariantForSummary[]): ProductSummary {
    const activeVariants = variants.filter(
      (variant) => variant.isActive && !variant.deletedAt,
    );
    const prices = activeVariants.map((variant) => Number(variant.price));
    const min = prices.length ? Math.min(...prices) : 0;
    const max = prices.length ? Math.max(...prices) : 0;
    const uniqueColors = [
      ...new Map(
        activeVariants.map((variant) => [variant.color.id, variant.color]),
      ).values(),
    ];
    const allSizeIds = new Set(
      activeVariants.flatMap((variant) =>
        variant.sizes.map((size) => size.size.id),
      ),
    );
    const maxDiscount = activeVariants.reduce(
      (acc, variant) => Math.max(acc, variant.percentDiscount),
      0,
    );
    const totalQty = activeVariants.reduce(
      (acc, variant) =>
        acc + variant.sizes.reduce((qty, size) => qty + size.quantity, 0),
      0,
    );

    const stockStatus =
      totalQty === 0
        ? STOCK_STATUS.OUT_OF_STOCK
        : totalQty <= LOW_STOCK_THRESHOLD
          ? STOCK_STATUS.LOW_STOCK
          : STOCK_STATUS.IN_STOCK;

    return {
      variantSummary: {
        total: variants.length,
        active: activeVariants.length,
        colors: uniqueColors,
        colorCount: uniqueColors.length,
        sizeCount: allSizeIds.size,
        priceRange: { min, max, isSinglePrice: min === max },
        discount: { hasDiscount: maxDiscount > 0, maxPercent: maxDiscount },
      },
      totalQuantity: totalQty,
      stockStatus,
    };
  },
};
