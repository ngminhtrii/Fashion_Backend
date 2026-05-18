import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import {
  CHAT_PRODUCT_SELECT,
  ChatProductRow,
  ProductSearchFilters,
  ProductSearchHit,
} from '../types/ai/product-search.types';
import {
  computeMetadataOverlapScore,
  isFullTextQueryValid,
  mergeSearchScores,
  sanitizeFullTextQuery,
} from '../common/utils/product-fulltext.util';

const BASE_WHERE: Prisma.ProductWhereInput = {
  deletedAt: null,
  isActive: true,
};

const buildMetadataWhere = (filters: ProductSearchFilters): Prisma.ProductWhereInput => {
  const and: Prisma.ProductWhereInput[] = [];

  if (filters.categoryId) {
    and.push({ categoryId: filters.categoryId });
  }

  if (filters.gender) {
    and.push({
      OR: [{ gender: filters.gender }, { gender: 'unisex' }, { gender: null }],
    });
  }

  if (filters.styles.length) {
    and.push({ styles: { hasSome: filters.styles } });
  }
  if (filters.occasions.length) {
    and.push({ occasions: { hasSome: filters.occasions } });
  }
  if (filters.colors.length) {
    and.push({ colors: { hasSome: filters.colors } });
  }
  if (filters.fits.length) {
    and.push({ fits: { hasSome: filters.fits } });
  }
  if (filters.seasons.length) {
    and.push({ seasons: { hasSome: filters.seasons } });
  }

  return and.length ? { AND: and } : {};
};

const scoreMetadata = (
  row: ChatProductRow & {
    gender: string | null;
    styles: string[];
    occasions: string[];
    colors: string[];
    fits: string[];
    seasons: string[];
  },
  filters: ProductSearchFilters,
): number => {
  let score = 0;
  if (filters.categoryId) score += 1;
  if (filters.gender && (row.gender === filters.gender || row.gender === 'unisex')) {
    score += 0.5;
  }
  score += computeMetadataOverlapScore(row.styles, filters.styles);
  score += computeMetadataOverlapScore(row.occasions, filters.occasions);
  score += computeMetadataOverlapScore(row.colors, filters.colors);
  score += computeMetadataOverlapScore(row.fits, filters.fits);
  score += computeMetadataOverlapScore(row.seasons, filters.seasons);
  return score;
};

type FtsRow = {
  product_id: string;
  rank: number;
};

export const productSearchRepository = {
  async resolveCategoryIdBySlug(slug: string): Promise<string | undefined> {
    const category = await prisma.category.findFirst({
      where: {
        deletedAt: null,
        isActive: true,
        OR: [{ slug }, { slug: { contains: slug, mode: 'insensitive' } }],
      },
      select: { id: true },
    });
    return category?.id;
  },

  async searchByMetadata(
    filters: ProductSearchFilters,
    limit: number,
  ): Promise<ProductSearchHit[]> {
    const hasMetadata =
      !!filters.categoryId ||
      !!filters.gender ||
      filters.styles.length > 0 ||
      filters.occasions.length > 0 ||
      filters.colors.length > 0 ||
      filters.fits.length > 0 ||
      filters.seasons.length > 0;

    if (!hasMetadata) return [];

    const rows = await prisma.product.findMany({
      where: { ...BASE_WHERE, ...buildMetadataWhere(filters) },
      take: Math.min(limit * 3, 60),
      orderBy: [{ rating: 'desc' }, { numReviews: 'desc' }],
      select: {
        ...CHAT_PRODUCT_SELECT,
        gender: true,
        styles: true,
        occasions: true,
        colors: true,
        fits: true,
        seasons: true,
      },
    });

    return rows
      .map((row) => {
        const metadataScore = scoreMetadata(row, filters);
        const textScore = 0;
        const totalScore = mergeSearchScores(metadataScore, textScore, row.rating);
        return {
          ...row,
          metadataScore,
          textScore,
          totalScore,
        };
      })
      .filter((r) => r.metadataScore > 0)
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, limit);
  },

  async searchByFullText(
    keywords: string,
    limit: number,
    excludeIds: string[] = [],
  ): Promise<ProductSearchHit[]> {
    const query = sanitizeFullTextQuery(keywords);
    if (!isFullTextQueryValid(query)) return [];

    const rows =
      excludeIds.length > 0
        ? await prisma.$queryRaw<FtsRow[]>`
            SELECT
              p.product_id,
              ts_rank(
                to_tsvector('simple', coalesce(p.name, '') || ' ' || coalesce(p.description, '')),
                plainto_tsquery('simple', ${query})
              )::float8 AS rank
            FROM product p
            WHERE p.deleted_at IS NULL
              AND p.is_active = true
              AND to_tsvector('simple', coalesce(p.name, '') || ' ' || coalesce(p.description, ''))
                  @@ plainto_tsquery('simple', ${query})
              AND p.product_id NOT IN (${Prisma.join(excludeIds)})
            ORDER BY rank DESC, p.rating DESC
            LIMIT ${limit}
          `
        : await prisma.$queryRaw<FtsRow[]>`
            SELECT
              p.product_id,
              ts_rank(
                to_tsvector('simple', coalesce(p.name, '') || ' ' || coalesce(p.description, '')),
                plainto_tsquery('simple', ${query})
              )::float8 AS rank
            FROM product p
            WHERE p.deleted_at IS NULL
              AND p.is_active = true
              AND to_tsvector('simple', coalesce(p.name, '') || ' ' || coalesce(p.description, ''))
                  @@ plainto_tsquery('simple', ${query})
            ORDER BY rank DESC, p.rating DESC
            LIMIT ${limit}
          `;

    if (!rows.length) return [];

    const ids = rows.map((r) => r.product_id);
    const rankById = new Map(rows.map((r) => [r.product_id, Number(r.rank)]));

    const products = await prisma.product.findMany({
      where: { id: { in: ids }, ...BASE_WHERE },
      select: CHAT_PRODUCT_SELECT,
    });

    const byId = new Map(products.map((p) => [p.id, p]));

    return ids
      .map((id) => {
        const product = byId.get(id);
        if (!product) return null;
        const textScore = rankById.get(id) ?? 0;
        const totalScore = mergeSearchScores(0, textScore, product.rating);
        return {
          ...product,
          metadataScore: 0,
          textScore,
          totalScore,
        };
      })
      .filter((p): p is ProductSearchHit => p !== null);
  },

  async searchByTermMatch(keywords: string, limit: number): Promise<ProductSearchHit[]> {
    const terms = sanitizeFullTextQuery(keywords)
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    if (!terms.length) return [];

    const rows = await prisma.product.findMany({
      where: {
        ...BASE_WHERE,
        AND: terms.map((term) => ({
          OR: [
            { name: { contains: term, mode: 'insensitive' as const } },
            { description: { contains: term, mode: 'insensitive' as const } },
          ],
        })),
      },
      take: limit,
      orderBy: [{ rating: 'desc' }, { numReviews: 'desc' }],
      select: CHAT_PRODUCT_SELECT,
    });

    return rows.map((row) => ({
      ...row,
      metadataScore: 0,
      textScore: 0.5,
      totalScore: mergeSearchScores(0, 0.5, row.rating),
    }));
  },

  mergeRankedResults(
    metadataHits: ProductSearchHit[],
    textHits: ProductSearchHit[],
    limit: number,
  ): ProductSearchHit[] {
    const merged = new Map<string, ProductSearchHit>();

    for (const hit of metadataHits) {
      merged.set(hit.id, { ...hit });
    }

    for (const hit of textHits) {
      const existing = merged.get(hit.id);
      if (existing) {
        const textScore = Math.max(existing.textScore, hit.textScore);
        const metadataScore = existing.metadataScore;
        merged.set(hit.id, {
          ...existing,
          textScore,
          totalScore: mergeSearchScores(metadataScore, textScore, existing.rating),
        });
      } else {
        merged.set(hit.id, { ...hit });
      }
    }

    return [...merged.values()]
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, limit);
  },
};
