import { generateUniqueSlug } from "../common/utils/slug";
import { AppError } from "../exceptions/app-error";
import {
  CreateCategoryDto,
  ToggleCategoryStatusDto,
  UpdateCategoryDto,
} from "../dto/category/category.dto";
import { toCategoryDto } from "../mapper/category.mapper";
import { categoryRepository } from "../repository/category.repository";
import { ErrorVi } from "../common/constants/error-messages.vi";

export const categoryService = {
  /**
   * Lấy danh sách danh mục
   * @param query Query
   * @param pagination Pagination
   * @returns Promise<{ data: CategoryDto[]; total: number; message: string }>
   */
  async getCategories(
    query: { isActive?: string; type?: string },
    pagination: { skip: number; limit: number },
  ) {
    const isActive =
      query.isActive !== undefined ? query.isActive === "true" : undefined;
    const type = query.type?.trim() || undefined;

    const where = {
      deletedAt: null as Date | null,
      ...(isActive !== undefined && { isActive }),
      ...(type && { type }),
    };
    const [categories, total] = await categoryRepository.list(
      where,
      pagination.skip,
      pagination.limit,
    );
    return { data: categories.map(toCategoryDto), total };
  },

  /**
   * Lấy danh sách danh mục đã xóa
   * @param pagination Pagination
   * @returns Promise<{ data: CategoryDto[]; total: number; message: string }>
   */
  async getDeletedCategories(pagination: { skip: number; limit: number }) {
    const [categories, total] = await categoryRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return { data: categories.map(toCategoryDto), total };
  },

  /**
   * Lấy danh mục theo ID
   * @param id ID danh mục
   * @returns Promise<{ data: CategoryDto; message: string }>
   */
  async getCategoryById(id: string) {
    const category = await categoryRepository.findActiveById(id);
    if (!category) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);
    return {
      data: toCategoryDto(category),
      message: "Đã lấy danh mục thành công",
    };
  },

  /**
   * Lấy danh mục theo slug
   * @param slug Slug
   * @returns Promise<{ data: CategoryDto; message: string }>
   */
  async getCategoryBySlug(slug: string) {
    const category = await categoryRepository.findActiveBySlug(slug);
    if (!category) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);
    return {
      data: toCategoryDto(category),
      message: "Đã lấy danh mục thành công",
    };
  },

  /**
   * Tạo danh mục
   * @param payload Payload
   * @returns Promise<{ data: CategoryDto; message: string; statusCode: number }>
   */
  async createCategory(payload: CreateCategoryDto) {
    const data = payload;
    const slug = await generateUniqueSlug(data.name, "category");
    const category = await categoryRepository.create({
      ...data,
      slug,
      type: data.type.trim(),
    });
    return {
      data: toCategoryDto(category),
      message: "Đã tạo danh mục thành công",
      statusCode: 201,
    };
  },

  /**
   * Cập nhật danh mục
   * @param id ID danh mục
   * @param payload Payload
   * @returns Promise<{ data: CategoryDto; message: string }>
   */
  async updateCategory(id: string, payload: UpdateCategoryDto) {
    const data = payload;
    const existing = await categoryRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);

    let slug = existing.slug;
    if (data.name && data.name !== existing.name) {
      slug = await generateUniqueSlug(data.name, "category", id);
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
    return {
      data: toCategoryDto(category),
      message: "Đã cập nhật danh mục thành công",
    };
  },

  /**
   * Xóa danh mục
   * @param id ID danh mục
   * @param deletedById ID người xóa
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteCategory(id: string, deletedById: string) {
    const existing = await categoryRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);
    await categoryRepository.softDelete(id, deletedById);
    return { data: null, message: "Đã xóa danh mục thành công" };
  },

  /**
   * Khôi phục danh mục
   * @param id ID danh mục
   * @returns Promise<{ data: CategoryDto; message: string }>
   */
  async restoreCategory(id: string) {
    const existing = await categoryRepository.findTrashedById(id);
    if (!existing) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND_TRASH, 404);
    const category = await categoryRepository.restore(id);
    return {
      data: toCategoryDto(category),
      message: "Đã khôi phục danh mục thành công",
    };
  },

  /**
   * Bật/tắt trạng thái danh mục
   * @param id ID danh mục
   * @param payload Payload
   * @returns Promise<{ data: CategoryDto; message: string }>
   */
  async toggleCategoryStatus(id: string, payload: ToggleCategoryStatusDto) {
    const { isActive } = payload;
    const existing = await categoryRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);
    const category = await categoryRepository.update(id, { isActive });
    return {
      data: toCategoryDto(category),
      message: `Danh mục ${isActive ? "đã bật" : "đã tắt"}`,
    };
  },
};
