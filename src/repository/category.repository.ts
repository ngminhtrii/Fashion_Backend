import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

export const categoryRepository = {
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

  findActiveById(id: string) {
    return prisma.category.findFirst({ where: { id, deletedAt: null } });
  },

  findActiveBySlug(slug: string) {
    return prisma.category.findFirst({
      where: { slug, deletedAt: null, isActive: true },
    });
  },

  create(data: Prisma.CategoryCreateInput) {
    return prisma.category.create({ data });
  },

  update(id: string, data: Prisma.CategoryUpdateInput) {
    return prisma.category.update({ where: { id }, data });
  },

  softDelete(id: string, deletedById: string) {
    return prisma.category.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  findTrashedById(id: string) {
    return prisma.category.findFirst({
      where: { id, deletedAt: { not: null } },
    });
  },

  restore(id: string) {
    return prisma.category.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },
};
