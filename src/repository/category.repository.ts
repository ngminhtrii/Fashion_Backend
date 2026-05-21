import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

export const categoryRepository = {
  /**
   * Lấy danh sách danh mục
   * @param where Điều kiện
   * @param skip Skip
   * @param limit Limit
   * @returns Danh sách danh mục
   */
  list(where: Prisma.CategoryWhereInput, skip: number, limit: number) {
    return Promise.all([
      prisma.category.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: "asc" },
      }),
      prisma.category.count({ where }),
    ]);
  },

  /**
   * Lấy danh sách danh mục đã xóa
   * @param skip Skip
   * @param limit Limit
   * @returns Danh sách danh mục đã xóa
   */
  listDeleted(skip: number, limit: number) {
    const where: Prisma.CategoryWhereInput = { deletedAt: { not: null } };
    return Promise.all([
      prisma.category.findMany({
        where,
        skip,
        take: limit,
        orderBy: { deletedAt: "desc" },
      }),
      prisma.category.count({ where }),
    ]);
  },

  /**
   * Tìm danh mục hoạt động theo ID
   * @param id ID danh mục
   * @returns Danh mục hoạt động
   */
  findActiveById(id: string) {
    return prisma.category.findFirst({ where: { id, deletedAt: null } });
  },

  /**
   * Tìm danh mục hoạt động theo slug
   * @param slug Slug danh mục
   * @returns Danh mục hoạt động
   */
  findActiveBySlug(slug: string) {
    return prisma.category.findFirst({
      where: { slug, deletedAt: null, isActive: true },
    });
  },

  /**
   * Tạo danh mục
   * @param data Thông tin danh mục
   * @returns Danh mục đã tạo
   */
  create(data: Prisma.CategoryCreateInput) {
    return prisma.category.create({ data });
  },

  /**
   * Cập nhật danh mục
   * @param id ID danh mục
   * @param data Thông tin danh mục
   * @returns Danh mục đã cập nhật
   */
  update(id: string, data: Prisma.CategoryUpdateInput) {
    return prisma.category.update({ where: { id }, data });
  },

  /**
   * Xóa mềm danh mục
   * @param id ID danh mục
   * @param deletedById ID người xóa
   * @returns Danh mục đã xóa mềm
   */
  softDelete(id: string, deletedById: string) {
    return prisma.category.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  /**
   * Tìm danh mục đã xóa theo ID
   * @param id ID danh mục
   * @returns Danh mục đã xóa
   */
  findTrashedById(id: string) {
    return prisma.category.findFirst({
      where: { id, deletedAt: { not: null } },
    });
  },

  /**
   * Khôi phục danh mục
   * @param id ID danh mục
   * @returns Danh mục đã khôi phục
   */
  restore(id: string) {
    return prisma.category.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },
};
