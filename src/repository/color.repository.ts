import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

export const colorRepository = {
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

  findActiveById(id: string) {
    return prisma.color.findFirst({ where: { id, deletedAt: null } });
  },

  create(data: Prisma.ColorCreateInput) {
    return prisma.color.create({ data });
  },

  update(id: string, data: Prisma.ColorUpdateInput) {
    return prisma.color.update({ where: { id }, data });
  },

  softDelete(id: string, deletedById: string) {
    return prisma.color.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  findTrashedById(id: string) {
    return prisma.color.findFirst({ where: { id, deletedAt: { not: null } } });
  },

  restore(id: string) {
    return prisma.color.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },
};
