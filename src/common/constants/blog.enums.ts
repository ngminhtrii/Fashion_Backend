/** Mirror of Prisma `ArticleStatus` — use instead of `@prisma/client` import. */
export const ArticleStatus = {
  draft: 'draft',
  published: 'published',
  archived: 'archived',
} as const;

export type ArticleStatus = (typeof ArticleStatus)[keyof typeof ArticleStatus];

/** Mirror of Prisma `BlogContentType`. */
export const BlogContentType = {
  seo_article: 'seo_article',
  fashion_blog: 'fashion_blog',
  trend_article: 'trend_article',
  product_marketing: 'product_marketing',
  outfit_inspiration: 'outfit_inspiration',
  styling_guide: 'styling_guide',
} as const;

export type BlogContentType = (typeof BlogContentType)[keyof typeof BlogContentType];
