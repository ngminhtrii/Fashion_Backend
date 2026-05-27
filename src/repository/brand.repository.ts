import { selectOne, selectList, execute } from "../config/sql-mapper";
import type { BrandEntity } from "../types/entities";

export const brandRepository = {
  async listActive(filters: { isActive?: boolean }, skip: number, limit: number): Promise<[BrandEntity[], number]> {
    const param = { isActive: filters.isActive ?? null, limit, offset: skip };
    const [data, countRow] = await Promise.all([
      selectList<BrandEntity>("BrandMapper", "listActive", param),
      selectOne<{ count: string }>("BrandMapper", "countActive", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  async listDeleted(skip: number, limit: number): Promise<[BrandEntity[], number]> {
    const [data, countRow] = await Promise.all([
      selectList<BrandEntity>("BrandMapper", "listDeleted", { limit, offset: skip }),
      selectOne<{ count: string }>("BrandMapper", "countDeleted", {}),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  findActiveById(id: string) {
    return selectOne<BrandEntity>("BrandMapper", "findActiveById", { id });
  },

  findActiveByName(name: string) {
    return selectOne<{ id: string }>("BrandMapper", "findActiveByName", { name });
  },

  create(data: { name: string; slug: string; description?: string | null; logoUrl?: string | null; logoPublicId?: string | null; isActive?: boolean }) {
    return selectOne<BrandEntity>("BrandMapper", "create", {
      name: data.name,
      slug: data.slug,
      description: data.description ?? null,
      logoUrl: data.logoUrl ?? null,
      logoPublicId: data.logoPublicId ?? null,
      isActive: data.isActive ?? true,
    });
  },

  update(id: string, data: { name?: string; slug?: string; description?: string | null; logoUrl?: string | null; logoPublicId?: string | null; isActive?: boolean }) {
    return selectOne<BrandEntity>("BrandMapper", "update", {
      id,
      name: data.name ?? null,
      slug: data.slug ?? null,
      description: data.description ?? null,
      logoUrl: data.logoUrl ?? null,
      logoPublicId: data.logoPublicId ?? null,
      isActive: data.isActive ?? null,
    });
  },

  softDelete(id: string, deletedById: string) {
    return selectOne<BrandEntity>("BrandMapper", "softDelete", { id, deletedById });
  },

  findTrashedById(id: string) {
    return selectOne<BrandEntity>("BrandMapper", "findTrashedById", { id });
  },

  findTrashedByName(name: string) {
    return selectOne<BrandEntity>("BrandMapper", "findTrashedByName", { name });
  },

  restore(id: string) {
    return selectOne<BrandEntity>("BrandMapper", "restore", { id });
  },
};
