import slugify from "slugify";
import { ArticleStatus } from "../../common/constants/blog.enums";
import { blogRepository } from "../../repository/blog.repository";
import { blogContentAiService } from "./blog-content-ai.service";
import { sanitizeArticleContent } from "../../common/utils/sanitize-content.util";
import { buildPagination } from "../../common/utils/response";
import type {
  BlogArticleListQuery,
  BlogGenerateInput,
  UpsertBlogArticleInput,
} from "../../types/blog.types";
import { AppError } from "../../exceptions/app-error";

const toPublicCard = (row: {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  coverImageUrl: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  readTimeMinutes: number;
  category: { name: string; slug: string } | null;
}) => ({
  id: row.id,
  title: row.title,
  slug: row.slug,
  excerpt: row.excerpt,
  coverImageUrl: row.coverImageUrl,
  publishedAt: row.publishedAt?.toISOString() ?? row.createdAt.toISOString(),
  readTimeMinutes: row.readTimeMinutes,
  category: row.category,
});

const toAdminDetail = (
  row: NonNullable<Awaited<ReturnType<typeof blogRepository.findById>>>,
) => ({
  id: row.id,
  title: row.title,
  slug: row.slug,
  excerpt: row.excerpt,
  content: row.content,
  coverImageUrl: row.coverImageUrl,
  contentType: row.contentType,
  tone: row.tone,
  audience: row.audience,
  language: row.language,
  season: row.season,
  gender: row.gender,
  style: row.style,
  status: row.status,
  publishedAt: row.publishedAt?.toISOString() ?? null,
  readTimeMinutes: row.readTimeMinutes,
  hashtags: row.hashtags,
  ctaText: row.ctaText,
  ctaLink: row.ctaLink,
  generatedByAI: row.generatedByAI,
  regenerateCount: row.regenerateCount,
  categoryId: row.categoryId,
  category: row.category,
  seo: row.seo,
  productIds: row.productRefs.map((r) => r.productId),
  products: row.productRefs.map((r) => ({
    id: r.product.id,
    name: r.product.name,
    slug: r.product.slug,
    imageUrl: r.product.images[0]?.url ?? null,
    label: r.label,
  })),
  tags: row.tags.map((t) => t.tag),
  isFeatured: Boolean(row.featured),
  featuredSortOrder: row.featured?.sortOrder ?? 0,
  createdAt: row.createdAt.toISOString(),
  updatedAt: row.updatedAt.toISOString(),
});

export const blogArticleService = {
  async getHomeNews(limit = 3) {
    let rows = await blogRepository.findFeaturedHome(limit);
    if (rows.length < limit) {
      const published = await blogRepository.findPublishedList(limit);
      const ids = new Set(rows.map((r) => r.id));
      for (const p of published) {
        if (rows.length >= limit) break;
        if (!ids.has(p.id)) rows.push(p);
      }
    }
    return {
      data: rows.map(toPublicCard),
      message: "Đã lấy tin tức thời trang thành công",
    };
  },

  async getPublicBySlug(slug: string) {
    const row = await blogRepository.findBySlugPublic(slug);
    if (!row) throw new AppError("Bài viết không tồn tại", 404);
    return {
      data: toAdminDetail(row),
      message: "Đã lấy bài viết thành công",
    };
  },

  async listAdmin(query: BlogArticleListQuery) {
    const { items, total, page, limit } = await blogRepository.listAdmin(query);
    return {
      data: items.map((r) => ({
        id: r.id,
        title: r.title,
        slug: r.slug,
        excerpt: r.excerpt.slice(0, 160),
        status: r.status,
        coverImageUrl: r.coverImageUrl,
        generatedByAI: r.generatedByAI,
        publishedAt: r.publishedAt?.toISOString() ?? null,
        updatedAt: r.updatedAt.toISOString(),
        category: r.category,
        seoScore: r.seo?.seoScore ?? null,
        productCount: r._count.productRefs,
        isFeatured: Boolean(r.featured),
      })),
      pagination: buildPagination(page, limit, total),
      message: "Đã lấy danh sách bài viết thành công",
    };
  },

  async getAdminById(id: string) {
    const row = await blogRepository.findById(id);
    if (!row) throw new AppError("Bài viết không tồn tại", 404);
    return { data: toAdminDetail(row), message: "Đã lấy bài viết thành công" };
  },

  async generateWithAi(input: BlogGenerateInput, adminUserId?: string) {
    const generated = await blogContentAiService.generate(input, adminUserId);
    return { data: generated, message: "Đã tạo nội dung từ AI thành công" };
  },

  async createFromInput(input: UpsertBlogArticleInput, authorId?: string) {
    const slug = await this.ensureUniqueSlug(input.slug || input.title);
    const content = sanitizeArticleContent(input.content);
    const status = input.status ?? ArticleStatus.draft;

    const row = await blogRepository.createArticle({
      title: input.title,
      slug,
      excerpt: input.excerpt,
      content,
      coverImageUrl: input.coverImageUrl ?? null,
      contentType: input.contentType,
      tone: input.tone,
      audience: input.audience,
      language: input.language ?? "vi",
      season: input.season,
      gender: input.gender,
      style: input.style,
      status,
      publishedAt:
        status === ArticleStatus.published
          ? input.publishedAt
            ? new Date(input.publishedAt)
            : new Date()
          : null,
      readTimeMinutes: input.readTimeMinutes ?? 5,
      hashtags: input.hashtags ?? [],
      ctaText: input.ctaText,
      ctaLink: input.ctaLink,
      generatedByAI: false,
      author: authorId ? { connect: { id: authorId } } : undefined,
      category: input.categoryId
        ? { connect: { id: input.categoryId } }
        : undefined,
    });

    await this.applyRelations(row.id, input);
    const full = await blogRepository.findById(row.id);
    return {
      data: toAdminDetail(full!),
      message: "Đã tạo bài viết thành công",
    };
  },

  async createFromAiPayload(
    generated: Awaited<ReturnType<typeof blogContentAiService.generate>>,
    meta: BlogGenerateInput,
    authorId?: string,
  ) {
    return this.createFromInput(
      {
        title: generated.title,
        slug: generated.slug,
        excerpt: generated.excerpt,
        content: generated.contentMarkdown,
        contentType: meta.contentType,
        tone: meta.tone,
        audience: meta.audience,
        language: meta.language,
        season: meta.season,
        gender: meta.gender,
        style: meta.style,
        readTimeMinutes: generated.readTimeMinutes,
        hashtags: generated.hashtags,
        ctaText: generated.ctaText,
        ctaLink: generated.ctaLink,
        productIds: generated.suggestedProductIds,
        seo: {
          metaTitle: generated.seo.metaTitle,
          metaDescription: generated.seo.metaDescription,
          keywords: generated.seo.keywords,
          seoScore: generated.seo.seoScore,
          internalLinks: generated.seo.internalLinks,
        },
        status: ArticleStatus.draft,
      },
      authorId,
    ).then(async (res) => {
      await blogRepository.updateArticle(res.data.id, {
        generatedByAI: true,
      });
      const full = await blogRepository.findById(res.data.id);
      return {
        data: toAdminDetail(full!),
        message: "Đã tạo bản nháp từ AI thành công",
      };
    });
  },

  async update(id: string, input: UpsertBlogArticleInput) {
    const existing = await blogRepository.findById(id);
    if (!existing) throw new AppError("Bài viết không tồn tại", 404);

    const slug = input.slug
      ? await this.ensureUniqueSlug(input.slug, id)
      : existing.slug;

    const status = input.status ?? existing.status;
    const publishedAt =
      status === ArticleStatus.published
        ? input.publishedAt
          ? new Date(input.publishedAt)
          : (existing.publishedAt ?? new Date())
        : status === ArticleStatus.draft
          ? null
          : existing.publishedAt;

    await blogRepository.updateArticle(id, {
      title: input.title,
      slug,
      excerpt: input.excerpt,
      content: sanitizeArticleContent(input.content),
      coverImageUrl: input.coverImageUrl,
      contentType: input.contentType,
      tone: input.tone,
      audience: input.audience,
      language: input.language,
      season: input.season,
      gender: input.gender,
      style: input.style,
      status,
      publishedAt,
      readTimeMinutes: input.readTimeMinutes,
      hashtags: input.hashtags,
      ctaText: input.ctaText,
      ctaLink: input.ctaLink,
      category: input.categoryId
        ? { connect: { id: input.categoryId } }
        : input.categoryId === null
          ? { disconnect: true }
          : undefined,
    });

    await this.applyRelations(id, input);
    const full = await blogRepository.findById(id);
    return {
      data: toAdminDetail(full!),
      message: "Đã cập nhật bài viết thành công",
    };
  },

  async regenerate(id: string, input: BlogGenerateInput, adminUserId?: string) {
    const existing = await blogRepository.findById(id);
    if (!existing) throw new AppError("Bài viết không tồn tại", 404);

    const generated = await blogContentAiService.generate(input, adminUserId);

    await blogRepository.updateArticle(id, {
      title: generated.title,
      slug: await this.ensureUniqueSlug(generated.slug, id),
      excerpt: generated.excerpt,
      content: sanitizeArticleContent(generated.contentMarkdown),
      readTimeMinutes: generated.readTimeMinutes,
      hashtags: generated.hashtags,
      ctaText: generated.ctaText,
      ctaLink: generated.ctaLink,
      generatedByAI: true,
      regenerateCount: { increment: 1 },
    });

    await blogRepository.upsertSeo(id, {
      metaTitle: generated.seo.metaTitle,
      metaDescription: generated.seo.metaDescription,
      keywords: generated.seo.keywords,
      seoScore: generated.seo.seoScore,
      internalLinks: generated.seo.internalLinks,
    });

    if (generated.suggestedProductIds.length) {
      await blogRepository.replaceProductRefs(
        id,
        generated.suggestedProductIds,
      );
    }

    const full = await blogRepository.findById(id);
    return {
      data: { article: toAdminDetail(full!), generated },
      message: "Đã tạo lại bài viết thành công",
    };
  },

  async remove(id: string) {
    await blogRepository.deleteArticle(id);
    return { data: null, message: "Đã xóa bài viết thành công" };
  },

  async listCategories() {
    const rows = await blogRepository.listCategories();
    return { data: rows, message: "Đã lấy danh sách danh mục thành công" };
  },

  async listTrendingKeywords() {
    const rows = await blogRepository.listTrendingKeywords();
    return {
      data: rows,
      message: "Đã lấy danh sách từ khóa xu hướng thành công",
    };
  },

  async applyRelations(articleId: string, input: UpsertBlogArticleInput) {
    if (input.seo) {
      await blogRepository.upsertSeo(articleId, {
        metaTitle: input.seo.metaTitle,
        metaDescription: input.seo.metaDescription,
        keywords: input.seo.keywords ?? [],
        ogImageUrl: input.seo.ogImageUrl ?? null,
        canonicalUrl: input.seo.canonicalUrl ?? null,
        seoScore: input.seo.seoScore ?? null,
        internalLinks: input.seo.internalLinks ?? [],
      });
    }
    if (input.productIds) {
      await blogRepository.replaceProductRefs(articleId, input.productIds);
    }
    if (input.tagNames) {
      await blogRepository.syncTags(articleId, input.tagNames);
    }
    if (input.isFeatured) {
      await blogRepository.upsertFeatured(
        articleId,
        input.featuredSortOrder ?? 0,
      );
    } else if (input.isFeatured === false) {
      await blogRepository.removeFeatured(articleId);
    }
  },

  async ensureUniqueSlug(base: string, excludeId?: string) {
    let slug =
      slugify(base, { lower: true, strict: true }) || `bai-viet-${Date.now()}`;
    const taken = await blogRepository.slugExists(slug, excludeId);
    if (!taken) return slug;
    slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    return slug;
  },
};
