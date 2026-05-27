import { selectList, selectOne } from "../config/sql-mapper";
import type { CreateBrandParam } from "../dto/brand/param/create-brand.param";
import type { UpdateBrandParam } from "../dto/brand/param/update-brand.param";
import type { BrandRecord } from "../mapper/brand.mapper";

const NS = "BrandMapper";

export const brandRepository = {
  async listActive(
    filters: { isActive?: boolean },
    skip: number,
    limit: number,
  ): Promise<[BrandRecord[], number]> {
    const param = { isActive: filters.isActive ?? null, limit, offset: skip };
    const [data, countRow] = await Promise.all([
      selectList<BrandRecord>(NS, "listActive", param),
      selectOne<{ count: string }>(NS, "countActive", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  async listDeleted(skip: number, limit: number): Promise<[BrandRecord[], number]> {
    const [data, countRow] = await Promise.all([
      selectList<BrandRecord>(NS, "listDeleted", { limit, offset: skip }),
      selectOne<{ count: string }>(NS, "countDeleted", {}),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  findActiveById(brandId: string) {
    return selectOne<BrandRecord>(NS, "findActiveById", { brandId });
  },

  findActiveByName(name: string) {
    return selectOne<{ brand_id: string }>(NS, "findActiveByName", { name });
  },

  createBrand(param: CreateBrandParam) {
    return selectOne<BrandRecord>(NS, "createBrand", { ...param });
  },

  update(param: UpdateBrandParam) {
    return selectOne<BrandRecord>(NS, "update", { ...param });
  },

  softDelete(brandId: string, deletedById: string) {
    return selectOne<BrandRecord>(NS, "softDelete", { brandId, deletedById });
  },

  findTrashedById(brandId: string) {
    return selectOne<BrandRecord>(NS, "findTrashedById", { brandId });
  },

  findTrashedByName(name: string) {
    return selectOne<{ brand_id: string }>(NS, "findTrashedByName", { name });
  },

  restore(brandId: string) {
    return selectOne<BrandRecord>(NS, "restore", { brandId });
  },
};
