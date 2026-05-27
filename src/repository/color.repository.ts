import { selectOne, selectList } from "../config/sql-mapper";
import type { ColorEntity } from "../types/entities";

export const colorRepository = {
  async listActive(skip: number, limit: number): Promise<[ColorEntity[], number]> {
    const [data, countRow] = await Promise.all([
      selectList<ColorEntity>("ColorMapper", "listActive", { limit, offset: skip }),
      selectOne<{ count: string }>("ColorMapper", "countActive", {}),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  async listDeleted(skip: number, limit: number): Promise<[ColorEntity[], number]> {
    const [data, countRow] = await Promise.all([
      selectList<ColorEntity>("ColorMapper", "listDeleted", { limit, offset: skip }),
      selectOne<{ count: string }>("ColorMapper", "countDeleted", {}),
    ]);
    return [data, parseInt(countRow?.count ?? "0", 10)];
  },

  findActiveById(id: string) {
    return selectOne<ColorEntity>("ColorMapper", "findActiveById", { id });
  },

  findActiveByName(name: string) {
    return selectOne<ColorEntity>("ColorMapper", "findActiveByName", { name });
  },

  create(data: { name: string; code?: string | null; colors?: string[]; type: string }) {
    return selectOne<ColorEntity>("ColorMapper", "create", {
      name: data.name,
      code: data.code ?? null,
      colors: data.colors ?? [],
      type: data.type,
    });
  },

  update(id: string, data: { name?: string; code?: string | null; colors?: string[]; type?: string }) {
    return selectOne<ColorEntity>("ColorMapper", "update", {
      id,
      name: data.name ?? null,
      code: data.code ?? null,
      colors: data.colors ?? null,
      type: data.type ?? null,
    });
  },

  softDelete(id: string, deletedById: string) {
    return selectOne<ColorEntity>("ColorMapper", "softDelete", { id, deletedById });
  },

  findTrashedById(id: string) {
    return selectOne<ColorEntity>("ColorMapper", "findTrashedById", { id });
  },

  findTrashedByName(name: string) {
    return selectOne<ColorEntity>("ColorMapper", "findTrashedByName", { name });
  },

  restore(id: string) {
    return selectOne<ColorEntity>("ColorMapper", "restore", { id });
  },
};
