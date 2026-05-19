import type { ArticleStatus, BlogContentType } from '../common/constants/blog.enums';

export type BlogGenerateInput = {
  topic: string;
  tone: string;
  audience: string;
  contentType: BlogContentType;
  language?: string;
  season?: string;
  gender?: string;
  style?: string;
  length?: 'short' | 'medium' | 'long';
};

export type BlogAiGeneratedPayload = {
  title: string;
  excerpt: string;
  slug: string;
  contentMarkdown: string;
  hashtags: string[];
  ctaText: string;
  ctaLink: string;
  readTimeMinutes: number;
  seo: {
    metaTitle: string;
    metaDescription: string;
    keywords: string[];
    seoScore: number;
    internalLinks: string[];
    ogImageSuggestion?: string;
  };
  suggestedProductIds: string[];
  suggestedProductSlugs: string[];
  imageSuggestions: string[];
  faqs: { question: string; answer: string }[];
};

export type BlogArticleListQuery = {
  page?: number;
  limit?: number;
  status?: ArticleStatus;
  search?: string;
  categoryId?: string;
};

export type UpsertBlogArticleInput = {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImageUrl?: string | null;
  contentType?: BlogContentType;
  tone?: string | null;
  audience?: string | null;
  language?: string;
  season?: string | null;
  gender?: string | null;
  style?: string | null;
  status?: ArticleStatus;
  publishedAt?: string | null;
  readTimeMinutes?: number;
  hashtags?: string[];
  ctaText?: string | null;
  ctaLink?: string | null;
  categoryId?: string | null;
  productIds?: string[];
  seo?: {
    metaTitle: string;
    metaDescription: string;
    keywords?: string[];
    ogImageUrl?: string | null;
    canonicalUrl?: string | null;
    seoScore?: number | null;
    internalLinks?: string[];
  };
  tagNames?: string[];
  isFeatured?: boolean;
  featuredSortOrder?: number;
};
