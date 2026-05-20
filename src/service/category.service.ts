import { generateUniqueSlug } from '../common/utils/slug';
import { AppError } from '../exceptions/app-error';
import {
  CreateCategoryDto,
  ToggleCategoryStatusDto,
  UpdateCategoryDto,
} from '../dto/category/category.dto';
import { toCategoryDto } from '../mapper/category.mapper';
import { categoryRepository } from '../repository/category.repository';
import { ErrorVi } from '../common/constants/error-messages.vi';

export const categoryService = {
  async getCategories(query: { isActive?: string; type?: string }, pagination: { skip: number; limit: number }) {
    const isActive = query.isActive !== undefined ? query.isActive === 'true' : undefined;
    const type = query.type?.trim() || undefined;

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
    if (!category) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);
    return { data: toCategoryDto(category), message: 'Category retrieved' };
  },

  async getCategoryBySlug(slug: string) {
    const category = await categoryRepository.findActiveBySlug(slug);
    if (!category) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);
    return { data: toCategoryDto(category), message: 'Category retrieved' };
  },

  async createCategory(payload: CreateCategoryDto) {
    const data = payload;
    const slug = await generateUniqueSlug(data.name, 'category');
    const category = await categoryRepository.create({
      ...data,
      slug,
      type: data.type.trim(),
    });
    return { data: toCategoryDto(category), message: 'Category created', statusCode: 201 };
  },

  async updateCategory(id: string, payload: UpdateCategoryDto) {
    const data = payload;
    const existing = await categoryRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);

    let slug = existing.slug;
    if (data.name && data.name !== existing.name) {
      slug = await generateUniqueSlug(data.name, 'category', id);
    }

    const category = await categoryRepository.update(id, {
      ...data,
      slug,
      ...(data.type && { type: data.type.trim() }),
      ...(data.bannerTitle !== undefined && { bannerTitle: data.bannerTitle }),
      ...(data.bannerSubtitle !== undefined && {
        bannerSubtitle: data.bannerSubtitle,
      }),
      ...(data.bannerImageUrl !== undefined && {
        bannerImageUrl: data.bannerImageUrl,
      }),
    });
    return { data: toCategoryDto(category), message: 'Category updated' };
  },

  async deleteCategory(id: string, deletedById: string) {
    const existing = await categoryRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);
    await categoryRepository.softDelete(id, deletedById);
    return { data: null, message: 'Category deleted' };
  },

  async restoreCategory(id: string) {
    const existing = await categoryRepository.findTrashedById(id);
    if (!existing) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND_TRASH, 404);
    const category = await categoryRepository.restore(id);
    return { data: toCategoryDto(category), message: 'Category restored' };
  },

  async toggleCategoryStatus(id: string, payload: ToggleCategoryStatusDto) {
    const { isActive } = payload;
    const existing = await categoryRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);
    const category = await categoryRepository.update(id, { isActive });
    return { data: toCategoryDto(category), message: `Category ${isActive ? 'activated' : 'deactivated'}` };
  },
};
