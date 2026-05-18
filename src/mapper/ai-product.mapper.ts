import { ChatProductRow } from '../types/ai/product-search.types';
import { ProductSearchHit } from '../types/ai/product-search.types';

export const toChatProductSummary = (product: ChatProductRow | ProductSearchHit) => {
  const variant = product.variants[0];
  const priceFrom = variant
    ? Number(variant.price) * (1 - (variant.percentDiscount ?? 0) / 100)
    : null;
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    category: product.category.name,
    brand: product.brand.name,
    rating: product.rating,
    priceFrom,
  };
};

export const toChatProductCards = (
  products: Array<{ id: string; name: string; slug: string }>,
) => products.map((p) => ({ id: p.id, name: p.name, slug: p.slug }));
