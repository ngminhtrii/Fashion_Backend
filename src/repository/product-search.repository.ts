import { pool } from "../config/database";
import type { ProductSearchFilters, ProductSearchHit } from "../types/ai/product-search.types";
import {
  computeMetadataOverlapScore,
  isFullTextQueryValid,
  mergeSearchScores,
  sanitizeFullTextQuery,
} from "../common/utils/product-fulltext.util";
import { selectOne } from "../config/sql-mapper";

type ProductRow = {
  id: string;
  name: string;
  slug: string;
  rating: number;
  categoryName: string;
  brandName: string;
  price: number | null;
  percentDiscount: number;
};

type ProductMetaRow = ProductRow & {
  gender: string | null;
  styles: string[];
  occasions: string[];
  colors: string[];
  fits: string[];
  seasons: string[];
};

const CHAT_SELECT_SQL = `
  p.product_id AS "id", p.name, p.slug, p.rating,
  cat.name AS "categoryName", br.name AS "brandName",
  v.price, v.percent_discount AS "percentDiscount"`;

const CHAT_META_SQL = `
  p.product_id AS "id", p.name, p.slug, p.rating,
  cat.name AS "categoryName", br.name AS "brandName",
  v.price, v.percent_discount AS "percentDiscount",
  p.gender, p.styles, p.occasions, p.colors, p.fits, p.seasons`;

const CHAT_JOINS = `
  FROM product p
  JOIN category cat ON p.category_id = cat.category_id
  JOIN brand br ON p.brand_id = br.brand_id
  LEFT JOIN LATERAL (
    SELECT price, percent_discount FROM variant
    WHERE product_id = p.product_id AND deleted_at IS NULL AND is_active = true
    LIMIT 1
  ) v ON true`;

function mapProductRow(row: ProductRow): Omit<ProductSearchHit, "metadataScore" | "textScore" | "totalScore"> {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    rating: Number(row.rating),
    category: { name: row.categoryName },
    brand: { name: row.brandName },
    variants: row.price != null ? [{ price: Number(row.price), percentDiscount: row.percentDiscount }] : [],
  };
}

const scoreMetadata = (
  row: ProductMetaRow,
  filters: ProductSearchFilters,
): number => {
  let score = 0;
  if (filters.categoryId) score += 1;
  if (filters.gender && (row.gender === filters.gender || row.gender === "unisex")) score += 0.5;
  score += computeMetadataOverlapScore(row.styles, filters.styles);
  score += computeMetadataOverlapScore(row.occasions, filters.occasions);
  score += computeMetadataOverlapScore(row.colors, filters.colors);
  score += computeMetadataOverlapScore(row.fits, filters.fits);
  score += computeMetadataOverlapScore(row.seasons, filters.seasons);
  return score;
};

export const productSearchRepository = {
  async resolveCategoryIdBySlug(slug: string): Promise<string | undefined> {
    const row = await selectOne<{ id: string }>("CategoryMapper", "findActiveBySlug", { slug });
    return row?.id;
  },

  async searchByMetadata(filters: ProductSearchFilters, limit: number): Promise<ProductSearchHit[]> {
    const hasMetadata =
      !!filters.categoryId || !!filters.gender ||
      filters.styles.length > 0 || filters.occasions.length > 0 ||
      filters.colors.length > 0 || filters.fits.length > 0 || filters.seasons.length > 0;

    if (!hasMetadata) return [];

    const andClauses: string[] = ["p.deleted_at IS NULL", "p.is_active = true"];
    const params: unknown[] = [];
    let idx = 1;

    if (filters.categoryId) { andClauses.push(`p.category_id = $${idx++}`); params.push(filters.categoryId); }
    if (filters.gender) { andClauses.push(`(p.gender = $${idx++} OR p.gender = 'unisex' OR p.gender IS NULL)`); params.push(filters.gender); }
    if (filters.styles.length) { andClauses.push(`p.styles && $${idx++}::text[]`); params.push(filters.styles); }
    if (filters.occasions.length) { andClauses.push(`p.occasions && $${idx++}::text[]`); params.push(filters.occasions); }
    if (filters.colors.length) { andClauses.push(`p.colors && $${idx++}::text[]`); params.push(filters.colors); }
    if (filters.fits.length) { andClauses.push(`p.fits && $${idx++}::text[]`); params.push(filters.fits); }
    if (filters.seasons.length) { andClauses.push(`p.seasons && $${idx++}::text[]`); params.push(filters.seasons); }

    params.push(Math.min(limit * 3, 60));
    const rows = await pool.query<ProductMetaRow>(
      `SELECT${CHAT_META_SQL}${CHAT_JOINS} WHERE ${andClauses.join(" AND ")} ORDER BY p.rating DESC, p.num_reviews DESC LIMIT $${idx}`,
      params,
    ).then((r) => r.rows);

    return rows
      .map((row) => {
        const metadataScore = scoreMetadata(row, filters);
        return { ...mapProductRow(row), metadataScore, textScore: 0, totalScore: mergeSearchScores(metadataScore, 0, Number(row.rating)) };
      })
      .filter((r) => r.metadataScore > 0)
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, limit);
  },

  async searchByFullText(keywords: string, limit: number, excludeIds: string[] = []): Promise<ProductSearchHit[]> {
    const query = sanitizeFullTextQuery(keywords);
    if (!isFullTextQueryValid(query)) return [];

    type FtsRow = { product_id: string; rank: number };
    const ftsParams: unknown[] = [query, limit];
    let ftsSQL: string;
    if (excludeIds.length) {
      ftsSQL = `SELECT p.product_id, ts_rank(to_tsvector('simple', coalesce(p.name, '') || ' ' || coalesce(p.description, '')), plainto_tsquery('simple', $1))::float8 AS rank FROM product p WHERE p.deleted_at IS NULL AND p.is_active = true AND to_tsvector('simple', coalesce(p.name, '') || ' ' || coalesce(p.description, '')) @@ plainto_tsquery('simple', $1) AND p.product_id != ALL($3::text[]) ORDER BY rank DESC, p.rating DESC LIMIT $2`;
      ftsParams.push(excludeIds);
    } else {
      ftsSQL = `SELECT p.product_id, ts_rank(to_tsvector('simple', coalesce(p.name, '') || ' ' || coalesce(p.description, '')), plainto_tsquery('simple', $1))::float8 AS rank FROM product p WHERE p.deleted_at IS NULL AND p.is_active = true AND to_tsvector('simple', coalesce(p.name, '') || ' ' || coalesce(p.description, '')) @@ plainto_tsquery('simple', $1) ORDER BY rank DESC, p.rating DESC LIMIT $2`;
    }

    const ftsRows = await pool.query<FtsRow>(ftsSQL, ftsParams).then((r) => r.rows);
    if (!ftsRows.length) return [];

    const ids = ftsRows.map((r) => r.product_id);
    const rankById = new Map(ftsRows.map((r) => [r.product_id, Number(r.rank)]));

    const products = await pool.query<ProductRow>(
      `SELECT${CHAT_SELECT_SQL}${CHAT_JOINS} WHERE p.product_id = ANY($1) AND p.deleted_at IS NULL AND p.is_active = true`,
      [ids],
    ).then((r) => r.rows);

    const byId = new Map(products.map((p) => [p.id, p]));
    return ids
      .map((id) => {
        const product = byId.get(id);
        if (!product) return null;
        const textScore = rankById.get(id) ?? 0;
        return { ...mapProductRow(product), metadataScore: 0, textScore, totalScore: mergeSearchScores(0, textScore, Number(product.rating)) };
      })
      .filter((p): p is ProductSearchHit => p !== null);
  },

  async searchByTermMatch(keywords: string, limit: number): Promise<ProductSearchHit[]> {
    const terms = sanitizeFullTextQuery(keywords).split(/\s+/).filter((t) => t.length >= 2);
    if (!terms.length) return [];

    const andClauses = terms.map((term, i) => {
      const idx = i * 2;
      return `(LOWER(p.name) LIKE LOWER($${idx + 1}) OR LOWER(p.description) LIKE LOWER($${idx + 2}))`;
    });
    const params: unknown[] = terms.flatMap((term) => [`%${term}%`, `%${term}%`]);
    params.push(limit);

    const rows = await pool.query<ProductRow>(
      `SELECT${CHAT_SELECT_SQL}${CHAT_JOINS} WHERE p.deleted_at IS NULL AND p.is_active = true AND ${andClauses.join(" AND ")} ORDER BY p.rating DESC, p.num_reviews DESC LIMIT $${params.length}`,
      params,
    ).then((r) => r.rows);

    return rows.map((row) => ({
      ...mapProductRow(row),
      metadataScore: 0, textScore: 0.5,
      totalScore: mergeSearchScores(0, 0.5, Number(row.rating)),
    }));
  },

  mergeRankedResults(metadataHits: ProductSearchHit[], textHits: ProductSearchHit[], limit: number): ProductSearchHit[] {
    const merged = new Map<string, ProductSearchHit>();
    for (const hit of metadataHits) merged.set(hit.id, { ...hit });
    for (const hit of textHits) {
      const existing = merged.get(hit.id);
      if (existing) {
        const textScore = Math.max(existing.textScore, hit.textScore);
        const metadataScore = existing.metadataScore;
        merged.set(hit.id, { ...existing, textScore, totalScore: mergeSearchScores(metadataScore, textScore, existing.rating) });
      } else {
        merged.set(hit.id, { ...hit });
      }
    }
    return [...merged.values()].sort((a, b) => b.totalScore - a.totalScore).slice(0, limit);
  },
};
