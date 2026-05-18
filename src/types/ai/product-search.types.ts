import { Prisma } from '@prisma/client';

/** Filters passed to Prisma metadata query + FTS fallback. */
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
    price: Prisma.Decimal;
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

export const CHAT_PRODUCT_SELECT = {
  id: true,
  name: true,
  slug: true,
  rating: true,
  category: { select: { name: true } },
  brand: { select: { name: true } },
  variants: {
    where: { deletedAt: null, isActive: true },
    take: 1,
    select: { price: true, percentDiscount: true },
  },
} as const;

export type ChatProductRow = Prisma.ProductGetPayload<{
  select: typeof CHAT_PRODUCT_SELECT;
}>;
