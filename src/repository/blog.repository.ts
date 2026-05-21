import type { Prisma } from "@prisma/client";
import { ArticleStatus } from "../common/constants/blog.enums";
import prisma from "../config/database";
import type { BlogArticleListQuery } from "../types/blog.types";

/** Shared include for article detail (admin + public slug). */
const articleInclude = {
  category: true,
  seo: true,
  productRefs: {
    orderBy: { sortOrder: "asc" as const },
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
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || `tag-${Date.now().toString(36)}`;
}

export const blogRepository = {
  /**
   * Lấy danh sách bài viết đã đăng
   * @param limit Số lượng bài viết
   * @returns Danh sách bài viết đã đăng
   */
  findPublishedList(limit: number) {
    return prisma.blogArticle.findMany({
      where: { status: ArticleStatus.published },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: limit,
      include: listCardInclude,
    });
  },

  /**
   * Lấy danh sách bài viết đã được đánh dấu là featured, với khoảng thời gian hoạt động tùy chọn
   * @param limit Số lượng bài viết
   * @returns Danh sách bài viết đã được đánh dấu là featured
   */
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
      orderBy: [{ featured: { sortOrder: "asc" } }, { publishedAt: "desc" }],
      take: limit,
      include: listCardInclude,
    });
  },

  /**
   * Tìm bài viết theo slug công khai
   * @param slug Slug bài viết
   * @returns Bài viết theo slug công khai
   */
  findBySlugPublic(slug: string) {
    return prisma.blogArticle.findFirst({
      where: { slug, status: ArticleStatus.published },
      include: articleInclude,
    });
  },

  /**
   * Tìm bài viết theo ID
   * @param id ID bài viết
   * @returns Bài viết theo ID
   */
  findById(id: string) {
    return prisma.blogArticle.findUnique({
      where: { id },
      include: articleInclude,
    });
  },

  /**
   * Lấy danh sách bài viết admin
   * @param query Query
   * @returns Danh sách bài viết admin
   */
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
        { title: { contains: q, mode: "insensitive" } },
        { excerpt: { contains: q, mode: "insensitive" } },
        { slug: { contains: q, mode: "insensitive" } },
      ];
    }

    const [items, total] = await Promise.all([
      prisma.blogArticle.findMany({
        where,
        skip,
        take: limit,
        orderBy: { updatedAt: "desc" },
        include: {
          ...listCardInclude,
          _count: { select: { productRefs: true } },
        },
      }),
      prisma.blogArticle.count({ where }),
    ]);

    return { items, total, page, limit };
  },

  /**
   * Kiểm tra xem slug đã tồn tại chưa
   * @param slug Slug
   * @param excludeId ID bài viết loại trừ
   * @returns Bài viết theo slug
   */
  slugExists(slug: string, excludeId?: string) {
    return prisma.blogArticle.findFirst({
      where: {
        slug,
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });
  },

  /**
   * Tạo bài viết
   * @param data Thông tin bài viết
   * @returns Bài viết đã tạo
   */
  createArticle(data: Prisma.BlogArticleCreateInput) {
    return prisma.blogArticle.create({
      data,
      include: articleInclude,
    });
  },

  /**
   * Cập nhật bài viết
   * @param id ID bài viết
   * @param data Thông tin bài viết
   * @returns Bài viết đã cập nhật
   */
  updateArticle(id: string, data: Prisma.BlogArticleUpdateInput) {
    return prisma.blogArticle.update({
      where: { id },
      data,
      include: articleInclude,
    });
  },

  /**
   * Xóa bài viết
   * @param id ID bài viết
   * @returns Bài viết đã xóa
   */
  deleteArticle(id: string) {
    return prisma.blogArticle.delete({ where: { id } });
  },

  /**
   * Thay thế sản phẩm tham chiếu
   * @param articleId ID bài viết
   * @param productIds ID sản phẩm
   * @returns Bài viết đã thay thế sản phẩm tham chiếu
   */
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
                label: index === 0 ? "Shop The Look" : null,
              })),
            }),
          ]
        : []),
    ]);
  },

  /**
   * Cập nhật SEO bài viết
   * @param articleId ID bài viết
   * @param data Thông tin SEO bài viết
   * @returns SEO bài viết đã cập nhật
   */
  upsertSeo(
    articleId: string,
    data: Omit<Prisma.BlogSEOCreateInput, "article" | "articleId">,
  ) {
    return prisma.blogSEO.upsert({
      where: { articleId },
      create: { articleId, ...data },
      update: data,
    });
  },

  /**
   * Cập nhật featured bài viết
   * @param articleId ID bài viết
   * @param sortOrder Thứ tự featured
   * @returns Featured bài viết đã cập nhật
   */
  upsertFeatured(articleId: string, sortOrder: number) {
    return prisma.featuredArticle.upsert({
      where: { articleId },
      create: { articleId, sortOrder },
      update: { sortOrder },
    });
  },

  /**
   * Xóa featured bài viết
   * @param articleId ID bài viết
   * @returns Featured bài viết đã xóa
   */
  removeFeatured(articleId: string) {
    return prisma.featuredArticle.deleteMany({ where: { articleId } });
  },

  /**
   * Đồng bộ tags bài viết
   * @param articleId ID bài viết
   * @param tagNames Tên tags
   * @returns Tags bài viết đã đồng bộ
   */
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

  /**
   * Ghi nhận lịch sử tạo nội dung AI
   * @param data Thông tin lịch sử tạo nội dung AI
   * @returns Lịch sử tạo nội dung AI đã ghi nhận
   */
  logGeneration(data: Prisma.AIContentGenerationHistoryCreateInput) {
    return prisma.aIContentGenerationHistory.create({ data });
  },

  /**
   * Lấy danh sách danh mục bài viết
   * @returns Danh sách danh mục bài viết
   */
  listCategories() {
    return prisma.blogCategory.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    });
  },

  /**
   * Lấy danh sách từ khóa trending
   * @param limit Số lượng từ khóa trending
   * @returns Danh sách từ khóa trending
   */
  listTrendingKeywords(limit = 20) {
    return prisma.trendingKeyword.findMany({
      where: { isActive: true },
      orderBy: { searchCount: "desc" },
      take: limit,
    });
  },

  /**
   * Tìm sản phẩm cho AI
   * @param limit Số lượng sản phẩm
   * @returns Danh sách sản phẩm
   */
  findProductsForAi(limit = 30) {
    return prisma.product.findMany({
      where: { isActive: true, deletedAt: null },
      take: limit,
      orderBy: { rating: "desc" },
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
