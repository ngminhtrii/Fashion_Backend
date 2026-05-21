import {
  LOW_STOCK_THRESHOLD,
  STOCK_STATUS,
} from "../../common/constants/product.constants";
import { ProductSummary, VariantForSummary } from "../../types/product.types";

export const productStockService = {
  /**
   * Tính toán tóm tắt biến thể
   * @param variants Danh sách biến thể
   * @returns ProductSummary
   */
  computeVariantSummary(variants: VariantForSummary[]): ProductSummary {
    const activeVariants = variants.filter(
      (variant) => variant.isActive && !variant.deletedAt,
    );
    const finalPrice = (variant: VariantForSummary): number => {
      const base = Number(variant.price);
      const pct = Number(variant.percentDiscount ?? 0);
      if (!Number.isFinite(base)) return NaN;
      const clampedPct = Math.min(100, Math.max(0, pct));
      return Math.round(base * (1 - clampedPct / 100));
    };
    const prices = activeVariants
      .map(finalPrice)
      .filter((p) => Number.isFinite(p));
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
