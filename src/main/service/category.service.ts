import { z } from 'zod';
import { CategoryType as PrismaCategoryType } from '@prisma/client';
import prisma from '../config/database';
import { generateUniqueSlug } from '../util/slug';
import { AppError } from '../exception/app-error';
import { toCategoryDto } from '../mapper/category.mapper';

const CategoryType = {
  CLOTHING: 'CLOTHING',
  FOOTWEAR: 'FOOTWEAR',
  HEADWEAR: 'HEADWEAR',
  BAG: 'BAG',
  BELT: 'BELT',
} as const;
type CategoryType = typeof CategoryType[keyof typeof CategoryType];

const categorySchema = z.object({
  name: z.string().min(2).max(100),
  type: z.enum(['CLOTHING', 'FOOTWEAR', 'HEADWEAR', 'BAG', 'BELT']),
  description: z.string().max(500).optional(),
});

export const categoryService = {
  async getCategories(query: { isActive?: string; type?: string }, pagination: { skip: number; limit: number }) {
    const isActive = query.isActive !== undefined ? query.isActive === 'true' : undefined;
    const type = query.type as CategoryType | undefined;

    const where = {
      deletedAt: null as Date | null,
      ...(isActive !== undefined && { isActive }),
      ...(type && { type }),
    };
    const [categories, total] = await Promise.all([
      prisma.category.findMany({ where, skip: pagination.skip, take: pagination.limit, orderBy: { name: 'asc' } }),
      prisma.category.count({ where }),
    ]);
    return { data: categories.map(toCategoryDto), total };
  },

  async getDeletedCategories(pagination: { skip: number; limit: number }) {
    const where = { deletedAt: { not: null } };
    const [categories, total] = await Promise.all([
      prisma.category.findMany({ where, skip: pagination.skip, take: pagination.limit, orderBy: { deletedAt: 'desc' } }),
      prisma.category.count({ where }),
    ]);
    return { data: categories.map(toCategoryDto), total };
  },

  async getCategoryById(id: string) {
    const category = await prisma.category.findFirst({ where: { id, deletedAt: null } });
    if (!category) throw new AppError('Category not found', 404);
    return { data: toCategoryDto(category), message: 'Category retrieved' };
  },

  async createCategory(payload: unknown) {
    const data = categorySchema.parse(payload);
    const slug = await generateUniqueSlug(data.name, 'category');
    const category = await prisma.category.create({ data: { ...data, slug, type: data.type as PrismaCategoryType } });
    return { data: toCategoryDto(category), message: 'Category created', statusCode: 201 };
  },

  async updateCategory(id: string, payload: unknown) {
    const data = categorySchema.partial().parse(payload);
    const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Category not found', 404);

    let slug = existing.slug;
    if (data.name && data.name !== existing.name) {
      slug = await generateUniqueSlug(data.name, 'category', id);
    }

    const category = await prisma.category.update({
      where: { id },
      data: { ...data, slug, ...(data.type && { type: data.type as PrismaCategoryType }) },
    });
    return { data: toCategoryDto(category), message: 'Category updated' };
  },

  async deleteCategory(id: string, deletedById: string) {
    const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Category not found', 404);
    await prisma.category.update({ where: { id }, data: { deletedAt: new Date(), deletedById } });
    return { data: null, message: 'Category deleted' };
  },

  async restoreCategory(id: string) {
    const existing = await prisma.category.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!existing) throw new AppError('Category not found in trash', 404);
    const category = await prisma.category.update({ where: { id }, data: { deletedAt: null, deletedById: null } });
    return { data: toCategoryDto(category), message: 'Category restored' };
  },

  async toggleCategoryStatus(id: string, payload: unknown) {
    const { isActive } = z.object({ isActive: z.boolean() }).parse(payload);
    const existing = await prisma.category.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Category not found', 404);
    const category = await prisma.category.update({ where: { id }, data: { isActive } });
    return { data: toCategoryDto(category), message: `Category ${isActive ? 'activated' : 'deactivated'}` };
  },
};
