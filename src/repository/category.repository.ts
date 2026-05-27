import { selectOne, selectList } from "../config/sql-mapper";
import type { CategoryEntity } from "../types/entities";

export const categoryRepository = {
  async list(
    filters: { isActive?: boolean; type?: string },
    skip: number,
    limit: number,
  ): Promise<[CategoryEntity[], number]> {
    const param = { isActive: filters.isActive ?? null, type: filters.type ?? null, limit, offset: skip };
    const [data, countRow] = await Promise.all([
      selectList<CategoryEntity>("CategoryMapper", "list", param),
      selectOne<{ count: string }>("CategoryMapper", "count", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  async listDeleted(skip: number, limit: number): Promise<[CategoryEntity[], number]> {
    const [data, countRow] = await Promise.all([
      selectList<CategoryEntity>("CategoryMapper", "listDeleted", { limit, offset: skip }),
      selectOne<{ count: string }>("CategoryMapper", "countDeleted", {}),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  findActiveById(id: string) {
    return selectOne<CategoryEntity>("CategoryMapper", "findActiveById", { id });
  },

  findActiveBySlug(slug: string) {
    return selectOne<CategoryEntity>("CategoryMapper", "findActiveBySlug", { slug });
  },

  create(data: {
    name: string;
    slug: string;
    type: string;
    description?: string | null;
    bannerTitle?: string | null;
    bannerSubtitle?: string | null;
    bannerImageUrl?: string | null;
    isActive?: boolean;
  }) {
    return selectOne<CategoryEntity>("CategoryMapper", "create", {
      name: data.name,
      slug: data.slug,
      type: data.type,
      description: data.description ?? null,
      bannerTitle: data.bannerTitle ?? null,
      bannerSubtitle: data.bannerSubtitle ?? null,
      bannerImageUrl: data.bannerImageUrl ?? null,
      isActive: data.isActive ?? true,
    });
  },

  update(id: string, data: {
    name?: string;
    slug?: string;
    type?: string;
    description?: string | null;
    bannerTitle?: string | null;
    bannerSubtitle?: string | null;
    bannerImageUrl?: string | null;
    isActive?: boolean;
  }) {
    return selectOne<CategoryEntity>("CategoryMapper", "update", {
      id,
      name: data.name ?? null,
      slug: data.slug ?? null,
      type: data.type ?? null,
      description: data.description ?? null,
      bannerTitle: data.bannerTitle ?? null,
      bannerSubtitle: data.bannerSubtitle ?? null,
      bannerImageUrl: data.bannerImageUrl ?? null,
      isActive: data.isActive ?? null,
    });
  },

  softDelete(id: string, deletedById: string) {
    return selectOne<CategoryEntity>("CategoryMapper", "softDelete", { id, deletedById });
  },

  findTrashedById(id: string) {
    return selectOne<CategoryEntity>("CategoryMapper", "findTrashedById", { id });
  },

  restore(id: string) {
    return selectOne<CategoryEntity>("CategoryMapper", "restore", { id });
  },
};
