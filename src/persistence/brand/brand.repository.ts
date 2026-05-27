import { selectList, selectOne } from "../../config/sql-mapper";
import type { CreateBrandParam } from "../../dto/brand/param/create-brand.param";
import type { UpdateBrandParam } from "../../dto/brand/param/update-brand.param";
import type { BrandEntity } from "../../types/entities";
import { toBrandEntity, toBrandIdOnly, type BrandDbRow } from "./brand-row.mapper";

/**
 * Implementation của BrandMapper.xml (Node không có @Mapper proxy).
 * Mỗi method ↔ một <select>|<insert>|<update> id trong XML.
 */
const NS = "BrandMapper";

async function selectBrandOne(
  statementId: string,
  param: Record<string, unknown> = {},
): Promise<BrandEntity | null> {
  const row = await selectOne<BrandDbRow>(NS, statementId, param);
  return row ? toBrandEntity(row) : null;
}

async function selectBrandList(
  statementId: string,
  param: Record<string, unknown> = {},
): Promise<BrandEntity[]> {
  const rows = await selectList<BrandDbRow>(NS, statementId, param);
  return rows.map(toBrandEntity);
}

export const brandRepository = {
  async listActive(
    filters: { isActive?: boolean },
    skip: number,
    limit: number,
  ): Promise<[BrandEntity[], number]> {
    const param = { isActive: filters.isActive ?? null, limit, offset: skip };
    const [data, countRow] = await Promise.all([
      selectBrandList("listActive", param),
      selectOne<{ count: string }>(NS, "countActive", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  async listDeleted(skip: number, limit: number): Promise<[BrandEntity[], number]> {
    const [data, countRow] = await Promise.all([
      selectBrandList("listDeleted", { limit, offset: skip }),
      selectOne<{ count: string }>(NS, "countDeleted", {}),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  findActiveById(brandId: string) {
    return selectBrandOne("findActiveById", { brandId });
  },

  async findActiveByName(name: string) {
    const row = await selectOne<{ brand_id: string }>(NS, "findActiveByName", { name });
    return row ? toBrandIdOnly(row) : null;
  },

  createBrand(param: CreateBrandParam) {
    return selectBrandOne("createBrand", { ...param });
  },

  update(param: UpdateBrandParam) {
    return selectBrandOne("update", { ...param });
  },

  softDelete(brandId: string, deletedById: string) {
    return selectBrandOne("softDelete", { brandId, deletedById });
  },

  findTrashedById(brandId: string) {
    return selectBrandOne("findTrashedById", { brandId });
  },

  findTrashedByName(name: string) {
    return selectBrandOne("findTrashedByName", { name });
  },

  restore(brandId: string) {
    return selectBrandOne("restore", { brandId });
  },
};
