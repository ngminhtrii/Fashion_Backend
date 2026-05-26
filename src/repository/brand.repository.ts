import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

export const brandRepository = {
  /**
   * Lấy danh sách thương hiệu chưa xóa (có thể lọc theo isActive)
   * @param filters isActive — tùy chọn
   * @param skip Skip
   * @param limit Limit
   * @returns Danh sách thương hiệu và tổng số bản ghi
   */
  listActive(filters: { isActive?: boolean }, skip: number, limit: number) {
    const where: Prisma.BrandWhereInput = {
      deletedAt: null,
      ...(filters.isActive !== undefined && { isActive: filters.isActive }),
    };
    return Promise.all([
      prisma.brand.findMany({
        where,
        skip,
        take: limit,
        orderBy: { name: "asc" },
      }),
      prisma.brand.count({ where }),
    ]);
  },

  /**
   * Lấy danh sách thương hiệu đã xóa
   * @param skip Skip
   * @param limit Limit
   * @returns Danh sách thương hiệu đã xóa
   */
  listDeleted(skip: number, limit: number) {
    const where: Prisma.BrandWhereInput = { deletedAt: { not: null } };
    return Promise.all([
      prisma.brand.findMany({
        where,
        skip,
        take: limit,
        orderBy: { deletedAt: "desc" },
      }),
      prisma.brand.count({ where }),
    ]);
  },

  /**
   * Tìm thương hiệu hoạt động theo ID
   * @param id ID thương hiệu
   * @returns Thương hiệu hoạt động
   */
  findActiveById(id: string) {
    return prisma.brand.findFirst({ where: { id, deletedAt: null } });
  },

  /**
   * Tìm thương hiệu hoạt động theo tên
   * @param name Tên thương hiệu
   * @returns Thương hiệu hoạt động
   */
  findActiveByName(name: string) {
    return prisma.brand.findFirst({
      where: {
        deletedAt: null,
        name: { equals: name, mode: "insensitive" },
      },
      select: { id: true },
    });
  },

  /**
   * Tạo thương hiệu
   * @param data Thông tin thương hiệu
   * @returns Thương hiệu đã tạo
   */
  create(data: Prisma.BrandCreateInput) {
    return prisma.brand.create({ data });
  },

  /**
   * Cập nhật thương hiệu
   * @param id ID thương hiệu
   * @param data Thông tin thương hiệu
   * @returns Thương hiệu đã cập nhật
   */
  update(id: string, data: Prisma.BrandUpdateInput) {
    return prisma.brand.update({ where: { id }, data });
  },

  /**
   * Xóa mềm thương hiệu
   * @param id ID thương hiệu
   * @param deletedById ID người xóa
   * @returns Thương hiệu đã xóa mềm
   */
  softDelete(id: string, deletedById: string) {
    return prisma.brand.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  /**
   * Tìm thương hiệu đã xóa theo ID
   * @param id ID thương hiệu
   * @returns Thương hiệu đã xóa
   */
  findTrashedById(id: string) {
    return prisma.brand.findFirst({ where: { id, deletedAt: { not: null } } });
  },

  /**
   * Tìm thương hiệu đã xóa theo tên
   * @param name Tên thương hiệu
   * @returns Thương hiệu đã xóa
   */
  findTrashedByName(name: string) {
    return prisma.brand.findFirst({ where: { name, deletedAt: { not: null } } });
  },

  /**
   * Khôi phục thương hiệu
   * @param id ID thương hiệu
   * @returns Thương hiệu đã khôi phục
   */
  restore(id: string) {
    return prisma.brand.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },
};
