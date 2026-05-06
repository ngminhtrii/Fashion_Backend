import { z } from 'zod';
import { CategoryType as PrismaCategoryType } from '@prisma/client';
import { generateUniqueSlug } from '../common/utils/slug';
import { AppError } from '../exceptions/app-error';
import { toCategoryDto } from '../mapper/category.mapper';
import { categoryRepository } from '../repository/category.repository';

const CategoryType = {
  clothing: 'clothing',
  footwear: 'footwear',
  headwear: 'headwear',
  bag: 'bag',
  belt: 'belt',
} as const;
type CategoryType = typeof CategoryType[keyof typeof CategoryType];

const categorySchema = z.object({
  name: z.string().min(2).max(100),
  type: z.enum(['clothing', 'footwear', 'headwear', 'bag', 'belt']),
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
    const [categories, total] = await categoryRepository.list(where, pagination.skip, pagination.limit);
    return { data: categories.map(toCategoryDto), total };
  },

  async getDeletedCategories(pagination: { skip: number; limit: number }) {
    const [categories, total] = await categoryRepository.listDeleted(pagination.skip, pagination.limit);
    return { data: categories.map(toCategoryDto), total };
  },

  async getCategoryById(id: string) {
    const category = await categoryRepository.findActiveById(id);
    if (!category) throw new AppError('Category not found', 404);
    return { data: toCategoryDto(category), message: 'Category retrieved' };
  },

  async createCategory(payload: unknown) {
    const data = categorySchema.parse(payload);
    const slug = await generateUniqueSlug(data.name, 'category');
    const category = await categoryRepository.create({
      ...data,
      slug,
      type: data.type as PrismaCategoryType,
    });
    return { data: toCategoryDto(category), message: 'Category created', statusCode: 201 };
  },

  async updateCategory(id: string, payload: unknown) {
    const data = categorySchema.partial().parse(payload);
    const existing = await categoryRepository.findActiveById(id);
    if (!existing) throw new AppError('Category not found', 404);

    let slug = existing.slug;
    if (data.name && data.name !== existing.name) {
      slug = await generateUniqueSlug(data.name, 'category', id);
    }

    const category = await categoryRepository.update(id, {
      ...data,
      slug,
      ...(data.type && { type: data.type as PrismaCategoryType }),
    });
    return { data: toCategoryDto(category), message: 'Category updated' };
  },

  async deleteCategory(id: string, deletedById: string) {
    const existing = await categoryRepository.findActiveById(id);
    if (!existing) throw new AppError('Category not found', 404);
    await categoryRepository.softDelete(id, deletedById);
    return { data: null, message: 'Category deleted' };
  },

  async restoreCategory(id: string) {
    const existing = await categoryRepository.findTrashedById(id);
    if (!existing) throw new AppError('Category not found in trash', 404);
    const category = await categoryRepository.restore(id);
    return { data: toCategoryDto(category), message: 'Category restored' };
  },

  async toggleCategoryStatus(id: string, payload: unknown) {
    const { isActive } = z.object({ isActive: z.boolean() }).parse(payload);
    const existing = await categoryRepository.findActiveById(id);
    if (!existing) throw new AppError('Category not found', 404);
    const category = await categoryRepository.update(id, { isActive });
    return { data: toCategoryDto(category), message: `Category ${isActive ? 'activated' : 'deactivated'}` };
  },
};
