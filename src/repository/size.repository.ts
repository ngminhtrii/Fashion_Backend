import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

export const sizeRepository = {
  /**
   * Lấy danh sách kích thước
   * @param where Where
   * @param skip Skip
   * @param limit Limit
   * @returns Danh sách kích thước hoạt động
   */
  listActive(where: Prisma.SizeWhereInput, skip: number, limit: number) {
    return Promise.all([
      prisma.size.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ type: "asc" }, { value: "asc" }],
      }),
      prisma.size.count({ where }),
    ]);
  },

  /**
   * Lấy danh sách kích thước đã xóa
   * @param skip Skip
   * @param limit Limit
   * @returns Danh sách kích thước đã xóa
   */
  listDeleted(skip: number, limit: number) {
    const where: Prisma.SizeWhereInput = { deletedAt: { not: null } };
    return Promise.all([
      prisma.size.findMany({
        where,
        skip,
        take: limit,
        orderBy: { deletedAt: "desc" },
      }),
      prisma.size.count({ where }),
    ]);
  },

  /**
   * Tìm kích thước theo loại
   * @param type Loại kích thước
   * @returns Danh sách kích thước theo loại
   */
  findByType(type: string) {
    return prisma.size.findMany({
      where: { type, deletedAt: null },
      orderBy: { value: "asc" },
    });
  },

  /**
   * Tìm kích thước theo ID
   * @param id ID kích thước
   * @returns Kích thước theo ID
   */
  findActiveById(id: string) {
    return prisma.size.findFirst({
      where: { id, deletedAt: null },
    });
  },

  /**
   * Tìm kích thước đã xóa theo ID
   * @param id ID kích thước
   * @returns Kích thước đã xóa theo ID
   */
  findTrashedById(id: string) {
    return prisma.size.findFirst({
      where: { id, deletedAt: { not: null } },
    });
  },

  /**
   * Tìm kích thước hoạt động theo giá trị
   * @param value Giá trị kích thước
   * @returns Kích thước hoạt động theo giá trị
   */
  findActiveByValue(value: number) {
    return prisma.size.findFirst({ where: { value, deletedAt: null } });
  },

  /**
   * Tìm kích thước đã xóa theo giá trị
   * @param value Giá trị kích thước
   * @returns Kích thước đã xóa theo giá trị
   */
  findTrashedByValue(value: number) {
    return prisma.size.findFirst({
      where: { value, deletedAt: { not: null } },
    });
  },

  /**
   * Tạo kích thước
   * @param data Data
   * @returns Kích thước đã tạo
   */
  create(data: Prisma.SizeCreateInput) {
    return prisma.size.create({ data });
  },

  /**
   * Cập nhật kích thước
   * @param id ID kích thước
   * @param data Data
   * @returns Kích thước đã cập nhật
   */
  update(id: string, data: Prisma.SizeUpdateInput) {
    return prisma.size.update({ where: { id }, data });
  },

  /**
   * Xóa kích thước
   * @param id ID kích thước
   * @param deletedById ID người xóa
   * @returns Kích thước đã xóa
   */
  softDelete(id: string, deletedById: string) {
    return prisma.size.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  /**
   * Khôi phục kích thước
   * @param id ID kích thước
   * @returns Kích thước đã khôi phục
   */
  restore(id: string) {
    return prisma.size.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },
};
