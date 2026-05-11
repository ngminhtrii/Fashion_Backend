import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

export const brandRepository = {
  listActive(where: Prisma.BrandWhereInput, skip: number, limit: number) {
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

  findActiveById(id: string) {
    return prisma.brand.findFirst({ where: { id, deletedAt: null } });
  },

  create(data: Prisma.BrandCreateInput) {
    return prisma.brand.create({ data });
  },

  update(id: string, data: Prisma.BrandUpdateInput) {
    return prisma.brand.update({ where: { id }, data });
  },

  softDelete(id: string, deletedById: string) {
    return prisma.brand.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  findTrashedById(id: string) {
    return prisma.brand.findFirst({ where: { id, deletedAt: { not: null } } });
  },

  restore(id: string) {
    return prisma.brand.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },
};
