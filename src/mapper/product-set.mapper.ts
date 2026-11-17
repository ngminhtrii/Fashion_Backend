import type {
  ProductSetDetail,
  ProductSetItemDetail,
  ProductSetItemRecord,
  ProductSetRecord,
  ProductSetSummary,
} from "../types/product-set.types";
import type { ProductDetail } from "../types/product.types";
import type { ProductSetImageDto } from "../types/product-set-image.types";

export const toProductSetSummary = (
  row: ProductSetRecord,
  itemCount = 0,
  price: {
    min: number;
    max: number;
  } = { min: 0, max: 0 },
  brandNames = "",
): ProductSetSummary => {
  const min = Number(price.min) || 0;
  const max = Number(price.max) || min;
  return {
    id: row.product_set_id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    coverImageUrl: row.cover_image_url,
    isActive: row.is_active,
    saleStatus: row.sale_status,
    displayOrder: row.display_order,
    itemCount,
    totalPrice: min,
    priceRange: {
      min: min || null,
      max: max || null,
      isSinglePrice: min === max,
    },
    brandNames,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
};

export const toProductSetItemDetail = (
  row: ProductSetItemRecord,
  product: ProductDetail | null,
): ProductSetItemDetail => ({
  id: row.product_set_item_id,
  productId: row.product_id,
  defaultVariantId: row.default_variant_id,
  roleLabel: row.role_label,
  isRequired: row.is_required,
  displayOrder: row.display_order,
  product,
});

const unitPriceOfVariant = (variant: {
  price: number;
  percentDiscount: number;
}): number => {
  const price = Number(variant.price ?? 0);
  const discount = Number(variant.percentDiscount ?? 0);
  if (discount > 0) return Math.round(price * (1 - discount / 100));
  return price;
};

const calcSetPriceRangeFromItems = (
  items: ProductSetItemDetail[],
): { min: number; max: number } => {
  let min = 0;
  let max = 0;
  for (const item of items) {
    const variants = item.product?.variants ?? [];
    if (!variants.length) continue;
    const prices = variants.map(unitPriceOfVariant);
    min += Math.min(...prices);
    max += Math.max(...prices);
  }
  return { min, max };
};

const brandNamesFromItems = (items: ProductSetItemDetail[]): string => {
  const names = new Set<string>();
  for (const item of items) {
    const name = item.product?.brand?.name?.trim();
    if (name) names.add(name);
  }
  return [...names].sort((a, b) => a.localeCompare(b, "vi")).join(", ");
};

export const toProductSetDetail = (
  row: ProductSetRecord,
  items: ProductSetItemDetail[],
  images: ProductSetImageDto[] = [],
): ProductSetDetail => ({
  ...toProductSetSummary(
    row,
    items.length,
    calcSetPriceRangeFromItems(items),
    brandNamesFromItems(items),
  ),
  items,
  images,
});
