/** Filters passed to metadata query + FTS fallback. */
export type ProductSearchFilters = {
  categoryId?: string;
  gender?: 'male' | 'female' | 'unisex';
  styles: string[];
  occasions: string[];
  colors: string[];
  fits: string[];
  seasons: string[];
  keywords: string;
};

export type ProductSearchHit = {
  id: string;
  name: string;
  slug: string;
  rating: number;
  category: { name: string };
  brand: { name: string };
  variants: {
    price: number;
    percentDiscount: number;
  }[];
  metadataScore: number;
  textScore: number;
  totalScore: number;
};

export type SearchRankingResult = {
  products: ProductSearchHit[];
  metadataMatchCount: number;
  fullTextMatchCount: number;
  usedFallback: boolean;
};

export type AIRecommendationResponse = {
  text: string;
  suggestions?: string[];
};

/** Shape of a chat product row from raw SQL. */
export type ChatProductRow = {
  id: string;
  name: string;
  slug: string;
  rating: number;
  category: { name: string };
  brand: { name: string };
  variants: { price: number; percentDiscount: number }[];
};
