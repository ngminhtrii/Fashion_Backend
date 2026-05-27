import { pool } from "../config/database";
import { selectOne, selectList, execute } from "../config/sql-mapper";
import { ArticleStatus } from "../common/constants/blog.enums";
import type {
  BlogArticleEntity,
  BlogSeoEntity,
  FeaturedArticleEntity,
  BlogTagEntity,
  BlogCategoryEntity,
  BlogProductRefEntity,
  AiContentGenEntity,
  TrendingKeywordEntity,
} from "../types/entities";
import type { BlogArticleListQuery } from "../types/blog.types";

const NS = "BlogMapper";

function slugFromTagName(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return slug || `tag-${Date.now().toString(36)}`;
}

type ProductRefWithProduct = BlogProductRefEntity & {
  product: {
    id: string;
    name: string;
    slug: string;
    brand: { id: string; name: string; slug: string; logoUrl: string | null } | null;
    category: { id: string; name: string; slug: string } | null;
    images: { url: string; isMain: boolean }[];
  } | null;
};

type ArticleWithRelations = BlogArticleEntity & {
  category: BlogCategoryEntity | null;
  seo: BlogSeoEntity | null;
  featured: FeaturedArticleEntity | null;
  tags?: BlogTagEntity[];
  productRefs?: ProductRefWithProduct[];
};

async function enrichArticleLight(article: BlogArticleEntity): Promise<ArticleWithRelations> {
  const [category, seo, featured] = await Promise.all([
    article.categoryId
      ? selectOne<BlogCategoryEntity>(NS, "findCategoryById", { id: article.categoryId }).catch(() => null)
      : Promise.resolve(null),
    selectOne<BlogSeoEntity>(NS, "findSeoByArticleId", { articleId: article.id }),
    selectOne<FeaturedArticleEntity>(NS, "findFeaturedByArticleId", { articleId: article.id }),
  ]);
  return { ...article, category: category ?? null, seo: seo ?? null, featured: featured ?? null };
}

async function enrichArticleFull(article: BlogArticleEntity): Promise<ArticleWithRelations> {
  const light = await enrichArticleLight(article);
  const [tags, refs] = await Promise.all([
    selectList<BlogTagEntity>(NS, "findTagsByArticleId", { articleId: article.id }),
    selectList<BlogProductRefEntity>(NS, "findProductRefsByArticleId", { articleId: article.id }),
  ]);

  const productIds = refs.map((r) => r.productId);
  let productMap = new Map<string, ProductRefWithProduct["product"]>();
  if (productIds.length) {
    const products = await pool.query<{
      id: string; name: string; slug: string;
      brandId: string; brandName: string; brandSlug: string; brandLogoUrl: string | null;
      catId: string; catName: string; catSlug: string;
    }>(
      `SELECT p.product_id AS "id", p.name, p.slug,
              b.brand_id AS "brandId", b.name AS "brandName", b.slug AS "brandSlug", b.logo_url AS "brandLogoUrl",
              c.category_id AS "catId", c.name AS "catName", c.slug AS "catSlug"
       FROM product p
       LEFT JOIN brand b ON p.brand_id = b.brand_id
       LEFT JOIN category c ON p.category_id = c.category_id
       WHERE p.product_id = ANY($1) AND p.deleted_at IS NULL`,
      [productIds],
    ).then((r) => r.rows);

    const mainImages = productIds.length
      ? await pool.query<{ productId: string; url: string }>(
          `SELECT product_id AS "productId", url FROM product_image WHERE product_id = ANY($1) AND is_main = true`,
          [productIds],
        ).then((r) => r.rows)
      : [];
    const imageMap = new Map(mainImages.map((img) => [img.productId, img.url]));

    productMap = new Map(products.map((p) => [
      p.id,
      {
        id: p.id, name: p.name, slug: p.slug,
        brand: { id: p.brandId, name: p.brandName, slug: p.brandSlug, logoUrl: p.brandLogoUrl },
        category: { id: p.catId, name: p.catName, slug: p.catSlug },
        images: imageMap.has(p.id) ? [{ url: imageMap.get(p.id)!, isMain: true }] : [],
      },
    ]));
  }

  const productRefs: ProductRefWithProduct[] = refs.map((r) => ({
    ...r,
    product: productMap.get(r.productId) ?? null,
  }));

  return { ...light, tags, productRefs };
}

export const blogRepository = {
  async findPublishedList(limit: number) {
    const rows = await selectList<BlogArticleEntity>(NS, "findPublishedList", { limit });
    return Promise.all(rows.map(enrichArticleLight));
  },

  async findFeaturedHome(limit: number) {
    const rows = await selectList<BlogArticleEntity>(NS, "findFeaturedHome", { limit });
    return Promise.all(rows.map(enrichArticleLight));
  },

  async findBySlugPublic(slug: string) {
    const row = await selectOne<BlogArticleEntity>(NS, "findBySlugPublic", { slug });
    if (!row) return null;
    return enrichArticleFull(row);
  },

  async findById(id: string) {
    const row = await selectOne<BlogArticleEntity>(NS, "findById", { id });
    if (!row) return null;
    return enrichArticleFull(row);
  },

  async listAdmin(query: BlogArticleListQuery) {
    const page = Math.max(query.page ?? 1, 1);
    const limit = Math.min(Math.max(query.limit ?? 20, 1), 50);
    const offset = (page - 1) * limit;
    const param = {
      status: query.status ?? null,
      categoryId: query.categoryId ?? null,
      search: query.search?.trim() ?? null,
      limit,
      offset,
    };
    const [rows, countRow] = await Promise.all([
      selectList<BlogArticleEntity>(NS, "listAdmin", param),
      selectOne<{ count: string }>(NS, "countAdmin", param),
    ]);
    const total = parseInt(countRow?.count ?? "0", 10);
    const items = await Promise.all(rows.map(enrichArticleLight));
    return { items, total, page, limit };
  },

  slugExists(slug: string, excludeId?: string) {
    return selectOne<{ id: string }>(NS, "slugExists", { slug, excludeId: excludeId ?? null });
  },

  async createArticle(data: Partial<BlogArticleEntity> & { title: string; slug: string }) {
    const row = await selectOne<BlogArticleEntity>(NS, "createArticle", {
      title: data.title,
      slug: data.slug,
      excerpt: data.excerpt ?? "",
      content: data.content ?? "",
      coverImageUrl: data.coverImageUrl ?? null,
      contentType: data.contentType ?? "fashion_blog",
      tone: data.tone ?? null,
      audience: data.audience ?? null,
      language: data.language ?? "vi",
      season: data.season ?? null,
      gender: data.gender ?? null,
      style: data.style ?? null,
      status: data.status ?? ArticleStatus.draft,
      publishedAt: data.publishedAt ?? null,
      readTimeMinutes: data.readTimeMinutes ?? 5,
      hashtags: data.hashtags ?? [],
      ctaText: data.ctaText ?? null,
      ctaLink: data.ctaLink ?? null,
      generatedByAi: data.generatedByAi ?? false,
      regenerateCount: data.regenerateCount ?? 0,
      authorId: data.authorId ?? null,
      categoryId: data.categoryId ?? null,
    });
    if (!row) throw new Error("Article creation failed");
    return enrichArticleFull(row);
  },

  async updateArticle(id: string, data: Partial<BlogArticleEntity>) {
    const row = await selectOne<BlogArticleEntity>(NS, "updateArticle", { id, ...data });
    if (!row) throw new Error("Article not found");
    return this.findById(id);
  },

  deleteArticle(id: string) {
    return execute(NS, "deleteArticle", { id });
  },

  async replaceProductRefs(articleId: string, productIds: string[]) {
    await execute(NS, "deleteProductRefs", { articleId });
    for (let i = 0; i < productIds.length; i++) {
      await execute(NS, "createProductRef", {
        articleId,
        productId: productIds[i],
        sortOrder: i,
        label: i === 0 ? "Shop The Look" : null,
      });
    }
  },

  upsertSeo(articleId: string, data: Partial<BlogSeoEntity>) {
    return execute(NS, "upsertSeo", {
      articleId,
      metaTitle: data.metaTitle ?? "",
      metaDescription: data.metaDescription ?? "",
      ogImageUrl: data.ogImageUrl ?? null,
      keywords: data.keywords ?? [],
      canonicalUrl: data.canonicalUrl ?? null,
      schemaJson: data.schemaJson ? JSON.stringify(data.schemaJson) : null,
      seoScore: data.seoScore ?? null,
      internalLinks: data.internalLinks ?? [],
    });
  },

  upsertFeatured(articleId: string, sortOrder: number) {
    return execute(NS, "upsertFeatured", { articleId, sortOrder });
  },

  removeFeatured(articleId: string) {
    return execute(NS, "removeFeatured", { articleId });
  },

  async syncTags(articleId: string, tagNames: string[]) {
    await execute(NS, "deleteArticleTags", { articleId });
    if (!tagNames.length) return;
    for (const name of tagNames) {
      const slug = slugFromTagName(name);
      const tag = await selectOne<{ id: string }>(NS, "upsertTag", { name, slug });
      if (tag?.id) {
        await execute(NS, "createArticleTag", { articleId, tagId: tag.id });
      }
    }
  },

  async logGeneration(data: Partial<AiContentGenEntity> & { inputJson: Record<string, unknown>; status: string }) {
    return execute(NS, "logGeneration", {
      articleId: data.articleId ?? null,
      adminUserId: data.adminUserId ?? null,
      inputJson: JSON.stringify(data.inputJson),
      outputJson: data.outputJson ? JSON.stringify(data.outputJson) : null,
      model: data.model ?? null,
      status: data.status,
      errorMessage: data.errorMessage ?? null,
    });
  },

  listCategories(): Promise<BlogCategoryEntity[]> {
    return selectList<BlogCategoryEntity>(NS, "listCategories", {});
  },

  listTrendingKeywords(limit = 20): Promise<TrendingKeywordEntity[]> {
    return selectList<TrendingKeywordEntity>(NS, "listTrendingKeywords", { limit });
  },

  findProductsForAi(limit = 30) {
    return pool.query<{
      id: string; name: string; slug: string; description: string;
      gender: string | null; styles: string[]; seasons: string[];
      categoryName: string; brandName: string;
    }>(
      `SELECT p.product_id AS "id", p.name, p.slug, p.description,
              p.gender, p.styles, p.seasons,
              cat.name AS "categoryName", br.name AS "brandName"
       FROM product p
       JOIN category cat ON p.category_id = cat.category_id
       JOIN brand br ON p.brand_id = br.brand_id
       WHERE p.is_active = true AND p.deleted_at IS NULL
       ORDER BY p.rating DESC
       LIMIT $1`,
      [limit],
    ).then((r) => r.rows.map((row) => {
      const { categoryName, brandName, ...rest } = row as typeof row & { categoryName: string; brandName: string };
      return { ...rest, category: { name: categoryName }, brand: { name: brandName } };
    }));
  },
};
