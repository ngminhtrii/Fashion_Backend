import { z } from 'zod';
import { ColorType as PrismaColorType } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../exception/app-error';
import { toColorDto } from '../mapper/color.mapper';

const colorSchema = z.object({
  name: z.string().min(2).max(100),
  code: z.string().optional(),
  colors: z.array(z.string()).min(1),
  type: z.enum(['SOLID', 'HALF']).optional().default('SOLID'),
});

export const colorService = {
  async getColors(pagination: { skip: number; limit: number }) {
    const where = { deletedAt: null };
    const [colors, total] = await Promise.all([
      prisma.color.findMany({ where, skip: pagination.skip, take: pagination.limit, orderBy: { name: 'asc' } }),
      prisma.color.count({ where }),
    ]);
    return { data: colors.map(toColorDto), total };
  },

  async getDeletedColors(pagination: { skip: number; limit: number }) {
    const where = { deletedAt: { not: null } };
    const [colors, total] = await Promise.all([
      prisma.color.findMany({ where, skip: pagination.skip, take: pagination.limit, orderBy: { deletedAt: 'desc' } }),
      prisma.color.count({ where }),
    ]);
    return { data: colors.map(toColorDto), total };
  },

  async getColorById(id: string) {
    const color = await prisma.color.findFirst({ where: { id, deletedAt: null } });
    if (!color) throw new AppError('Color not found', 404);
    return { data: toColorDto(color), message: 'Color retrieved' };
  },

  async createColor(payload: unknown) {
    const data = colorSchema.parse(payload);
    const color = await prisma.color.create({ data: { ...data, type: data.type as PrismaColorType } });
    return { data: toColorDto(color), message: 'Color created', statusCode: 201 };
  },

  async updateColor(id: string, payload: unknown) {
    const data = colorSchema.partial().parse(payload);
    const existing = await prisma.color.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Color not found', 404);
    const color = await prisma.color.update({
      where: { id },
      data: { ...data, ...(data.type && { type: data.type as PrismaColorType }) },
    });
    return { data: toColorDto(color), message: 'Color updated' };
  },

  async deleteColor(id: string, deletedById: string) {
    const existing = await prisma.color.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Color not found', 404);
    await prisma.color.update({ where: { id }, data: { deletedAt: new Date(), deletedById } });
    return { data: null, message: 'Color deleted' };
  },

  async restoreColor(id: string) {
    const existing = await prisma.color.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!existing) throw new AppError('Color not found in trash', 404);
    const color = await prisma.color.update({ where: { id }, data: { deletedAt: null, deletedById: null } });
    return { data: toColorDto(color), message: 'Color restored' };
  },
};
