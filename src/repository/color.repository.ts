import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

export const colorRepository = {
  /**
   * Lấy danh sách màu sắc hoạt động
   * @param skip Skip
   * @param limit Limit
   * @returns Danh sách màu sắc hoạt động
   */
  listActive(skip: number, limit: number) {
    const where: Prisma.ColorWhereInput = { deletedAt: null };
    return Promise.all([
      prisma.color.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: "asc" },
      }),
      prisma.color.count({ where }),
    ]);
  },

  /**
   * Lấy danh sách màu sắc đã xóa
   * @param skip Skip
   * @param limit Limit
   * @returns Danh sách màu sắc đã xóa
   */
  listDeleted(skip: number, limit: number) {
    const where: Prisma.ColorWhereInput = { deletedAt: { not: null } };
    return Promise.all([
      prisma.color.findMany({
        where,
        skip,
        take: limit,
        orderBy: { deletedAt: "desc" },
      }),
      prisma.color.count({ where }),
    ]);
  },

  /**
   * Tìm màu sắc hoạt động theo ID
   * @param id ID màu sắc
   * @returns Màu sắc hoạt động
   */
  findActiveById(id: string) {
    return prisma.color.findFirst({ where: { id, deletedAt: null } });
  },

  /**
   * Tìm màu sắc hoạt động theo tên
   * @param name Tên màu sắc
   * @returns Màu sắc hoạt động
   */
  findActiveByName(name: string) {
    return prisma.color.findFirst({ where: { name, deletedAt: null } });
  },

  /**
   * Tạo màu sắc
   * @param data Thông tin màu sắc
   * @returns Màu sắc đã cập nhật
   */
  create(data: Prisma.ColorCreateInput) {
    return prisma.color.create({ data });
  },

  /**
   * Cập nhật màu sắc
   * @param id ID màu sắc
   * @param data Thông tin màu sắc
   * @returns Màu sắc đã cập nhật
   */
  update(id: string, data: Prisma.ColorUpdateInput) {
    return prisma.color.update({ where: { id }, data });
  },

  /**
   * Xóa mềm màu sắc
   * @param id ID màu sắc
   * @param deletedById ID người xóa
   * @returns Màu sắc đã xóa mềm
   */
  softDelete(id: string, deletedById: string) {
    return prisma.color.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  /**
   * Tìm màu sắc đã xóa theo ID
   * @param id ID màu sắc
   * @returns Màu sắc đã xóa
   */
  findTrashedById(id: string) {
    return prisma.color.findFirst({ where: { id, deletedAt: { not: null } } });
  },

  /**
   * Tìm màu sắc đã xóa theo tên
   * @param name Tên màu sắc
   * @returns Màu sắc đã xóa
   */
  findTrashedByName(name: string) {
    return prisma.color.findFirst({
      where: { name, deletedAt: { not: null } },
    });
  },

  /**
   * Khôi phục màu sắc
   * @param id ID màu sắc
   * @returns Màu sắc đã khôi phục
   */
  restore(id: string) {
    return prisma.color.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },
};
