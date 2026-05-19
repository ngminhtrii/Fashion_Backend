import type { Prisma } from '@prisma/client';
import { ArticleStatus } from '../common/constants/blog.enums';
import prisma from '../config/database';
import type { BlogArticleListQuery } from '../types/blog.types';

/** Shared include for article detail (admin + public slug). */
const articleInclude = {
  category: true,
  seo: true,
  productRefs: {
    orderBy: { sortOrder: 'asc' as const },
    include: {
      product: {
        include: {
          images: { where: { isMain: true }, take: 1 },
          brand: true,
          category: true,
        },
      },
    },
  },
  tags: { include: { tag: true } },
  featured: true,
} satisfies Prisma.BlogArticleInclude;

const listCardInclude = {
  category: true,
  seo: true,
  featured: true,
} satisfies Prisma.BlogArticleInclude;

function slugFromTagName(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || `tag-${Date.now().toString(36)}`;
}

export const blogRepository = {
  findPublishedList(limit: number) {
    return prisma.blogArticle.findMany({
      where: { status: ArticleStatus.published },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take: limit,
      include: listCardInclude,
    });
  },

  /** Published articles marked featured, respecting optional active window. */
  findFeaturedHome(limit: number) {
    const now = new Date();
    return prisma.blogArticle.findMany({
      where: {
        status: ArticleStatus.published,
        featured: {
          is: {
            AND: [
              { OR: [{ activeFrom: null }, { activeFrom: { lte: now } }] },
              { OR: [{ activeUntil: null }, { activeUntil: { gte: now } }] },
            ],
          },
        },
      },
      orderBy: [{ featured: { sortOrder: 'asc' } }, { publishedAt: 'desc' }],
      take: limit,
      include: listCardInclude,
    });
  },

  findBySlugPublic(slug: string) {
    return prisma.blogArticle.findFirst({
      where: { slug, status: ArticleStatus.published },
      include: articleInclude,
    });
  },

  findById(id: string) {
    return prisma.blogArticle.findUnique({
      where: { id },
      include: articleInclude,
    });
  },

  async listAdmin(query: BlogArticleListQuery) {
    const page = Math.max(query.page ?? 1, 1);
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 50);
    const skip = (page - 1) * limit;

    const where: Prisma.BlogArticleWhereInput = {};
    if (query.status) where.status = query.status;
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.search?.trim()) {
      const q = query.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { excerpt: { contains: q, mode: 'insensitive' } },
        { slug: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.blogArticle.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          ...listCardInclude,
          _count: { select: { productRefs: true } },
        },
      }),
      prisma.blogArticle.count({ where }),
    ]);

    return { items, total, page, limit };
  },

  slugExists(slug: string, excludeId?: string) {
    return prisma.blogArticle.findFirst({
      where: {
        slug,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });
  },

  createArticle(data: Prisma.BlogArticleCreateInput) {
    return prisma.blogArticle.create({
      data,
      include: articleInclude,
    });
  },

  updateArticle(id: string, data: Prisma.BlogArticleUpdateInput) {
    return prisma.blogArticle.update({
      where: { id },
      data,
      include: articleInclude,
    });
  },

  deleteArticle(id: string) {
    return prisma.blogArticle.delete({ where: { id } });
  },

  replaceProductRefs(articleId: string, productIds: string[]) {
    return prisma.$transaction([
      prisma.blogProductReference.deleteMany({ where: { articleId } }),
      ...(productIds.length
        ? [
            prisma.blogProductReference.createMany({
              data: productIds.map((productId, index) => ({
                articleId,
                productId,
                sortOrder: index,
                label: index === 0 ? 'Shop The Look' : null,
              })),
            }),
          ]
        : []),
    ]);
  },

  upsertSeo(articleId: string, data: Omit<Prisma.BlogSEOCreateInput, 'article' | 'articleId'>) {
    return prisma.blogSEO.upsert({
      where: { articleId },
      create: { articleId, ...data },
      update: data,
    });
  },

  upsertFeatured(articleId: string, sortOrder: number) {
    return prisma.featuredArticle.upsert({
      where: { articleId },
      create: { articleId, sortOrder },
      update: { sortOrder },
    });
  },

  removeFeatured(articleId: string) {
    return prisma.featuredArticle.deleteMany({ where: { articleId } });
  },

  syncTags(articleId: string, tagNames: string[]) {
    return prisma.$transaction(async (tx) => {
      await tx.blogArticleTag.deleteMany({ where: { articleId } });
      if (!tagNames.length) return;

      const tags: { id: string }[] = await Promise.all(
        tagNames.map((name) => {
          const slug = slugFromTagName(name);
          return tx.blogTag.upsert({
            where: { slug },
            create: { name, slug },
            update: { name },
            select: { id: true },
          });
        }),
      );

      await tx.blogArticleTag.createMany({
        data: tags.map((t) => ({ articleId, tagId: t.id })),
        skipDuplicates: true,
      });
    });
  },

  logGeneration(data: Prisma.AIContentGenerationHistoryCreateInput) {
    return prisma.aIContentGenerationHistory.create({ data });
  },

  listCategories() {
    return prisma.blogCategory.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
  },

  listTrendingKeywords(limit = 20) {
    return prisma.trendingKeyword.findMany({
      where: { isActive: true },
      orderBy: { searchCount: 'desc' },
      take: limit,
    });
  },

  findProductsForAi(limit = 30) {
    return prisma.product.findMany({
      where: { isActive: true, deletedAt: null },
      take: limit,
      orderBy: { rating: 'desc' },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        gender: true,
        styles: true,
        seasons: true,
        category: { select: { name: true } },
        brand: { select: { name: true } },
      },
    });
  },
};
