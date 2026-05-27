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

type CatalogProduct = {
  id: string;
  name: string;
  rating: number;
  category: { name: string };
  brand: { name: string };
  variants: { price: number; percentDiscount: number }[];
};

export const toCatalogItems = (products: CatalogProduct[]): CatalogItemForAi[] =>
  products.map((p) => {
    const prices = p.variants.map(
      (v) => v.price * (1 - (v.percentDiscount ?? 0) / 100),
    );
    const minPrice = prices.length ? Math.min(...prices) : 0;
    const maxPrice = prices.length ? Math.max(...prices) : 0;
    return {
      id: p.id,
      name: p.name,
      category: p.category.name,
      brand: p.brand.name,
      rating: p.rating,
      minPrice,
      maxPrice,
      inStock: prices.length > 0,
    };
  });

export const sortProductsByIdOrder = <T extends { id: string }>(
  products: T[],
  orderedIds: string[],
): T[] => {
  const map = new Map(products.map((p) => [p.id, p]));
  return orderedIds.map((id) => map.get(id)).filter((p): p is T => Boolean(p));
};
