import { selectOne, selectList } from "../config/sql-mapper";
import type { SizeEntity } from "../types/entities";

export const sizeRepository = {
  async listActive(filters: { type?: string }, skip: number, limit: number): Promise<[SizeEntity[], number]> {
    const param = { type: filters.type ?? null, limit, offset: skip };
    const [data, countRow] = await Promise.all([
      selectList<SizeEntity>("SizeMapper", "listActive", param),
      selectOne<{ count: string }>("SizeMapper", "countActive", param),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  async listDeleted(skip: number, limit: number): Promise<[SizeEntity[], number]> {
    const [data, countRow] = await Promise.all([
      selectList<SizeEntity>("SizeMapper", "listDeleted", { limit, offset: skip }),
      selectOne<{ count: string }>("SizeMapper", "countDeleted", {}),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  findByType(type: string) {
    return selectList<SizeEntity>("SizeMapper", "findByType", { type });
  },

  findActiveById(id: string) {
    return selectOne<SizeEntity>("SizeMapper", "findActiveById", { id });
  },

  findTrashedById(id: string) {
    return selectOne<SizeEntity>("SizeMapper", "findTrashedById", { id });
  },

  findActiveByValueAndType(value: number, type: string, excludeId?: string) {
    return selectOne<SizeEntity>("SizeMapper", "findActiveByValueAndType", {
      value,
      type,
      excludeId: excludeId ?? null,
    });
  },

  findTrashedByValueAndType(value: number, type: string, excludeId?: string) {
    return selectOne<SizeEntity>("SizeMapper", "findTrashedByValueAndType", {
      value,
      type,
      excludeId: excludeId ?? null,
    });
  },

  create(data: { value: number; description?: string | null; type: string }) {
    return selectOne<SizeEntity>("SizeMapper", "create", {
      value: data.value,
      description: data.description ?? null,
      type: data.type,
    });
  },

  update(id: string, data: { value?: number; description?: string | null; type?: string }) {
    return selectOne<SizeEntity>("SizeMapper", "update", {
      id,
      value: data.value ?? null,
      description: data.description ?? null,
      type: data.type ?? null,
    });
  },

  softDelete(id: string, deletedById: string) {
    return selectOne<SizeEntity>("SizeMapper", "softDelete", { id, deletedById });
  },

  restore(id: string) {
    return selectOne<SizeEntity>("SizeMapper", "restore", { id });
  },
};
