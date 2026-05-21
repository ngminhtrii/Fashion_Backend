import type { CategoryType } from "@prisma/client";
import { AppError } from "../exceptions/app-error";
import { ErrorVi } from "../common/constants/error-messages.vi";
import { SuccessVi } from "../common/constants/success-messages.vi";
import {
  SIZE_CATEGORY_TYPES,
  type SizeCategoryType,
} from "../common/constants/size.constants";
import { resolveSizeCategoryType } from "../common/utils/category-type.util";
import type {
  SizeCreateInput,
  SizeUpdateInput,
} from "../dto/size/size.schemas";
import { sizeRepository } from "../repository/size.repository";

/**
 * Giải mã và xử lý loại kích thước
 * @param typeRaw Loại kích thước
 * @returns Loại kích thước
 */
const resolveRouteCategoryType = (typeRaw: string): CategoryType => {
  const decoded = decodeURIComponent(typeRaw);
  const resolved =
    resolveSizeCategoryType(decoded) ??
    (SIZE_CATEGORY_TYPES.includes(decoded as SizeCategoryType)
      ? (decoded as CategoryType)
      : null);

  if (!resolved) {
    throw new AppError(ErrorVi.INVALID_CATEGORY_TYPE, 400);
  }
  return resolved;
};

export const sizeService = {
  /**
   * Lấy danh sách kích thước
   * @param type Loại kích thước
   * @param pagination Pagination
   * @returns Promise<{ data: Size[]; total: number; message: string }>
   */
  async getSizes(
    type: SizeCategoryType | undefined,
    pagination: {
      skip: number;
      limit: number;
    },
  ) {
    const where = {
      deletedAt: null,
      ...(type && { type }),
    };
    const [sizes, total] = await sizeRepository.listActive(
      where,
      pagination.skip,
      pagination.limit,
    );
    return { data: sizes, total, message: SuccessVi.LIST_RETRIEVED };
  },

  /**
   * Lấy danh sách kích thước đã xóa
   * @param pagination Pagination
   * @returns Promise<{ data: Size[]; total: number; message: string }>
   */
  async getDeletedSizes(pagination: { skip: number; limit: number }) {
    const [sizes, total] = await sizeRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return { data: sizes, total, message: SuccessVi.LIST_RETRIEVED };
  },

  /**
   * Tìm kích thước theo ID
   * @param id ID kích thước
   * @returns Promise<{ data: Size; message: string }>
   */
  async getSizeById(id: string) {
    const size = await sizeRepository.findActiveById(id);
    if (!size) throw new AppError(ErrorVi.SIZE_NOT_FOUND, 404);
    return { data: size, message: SuccessVi.SIZE_RETRIEVED };
  },

  /**
   * Tìm kích thước theo loại
   * @param typeParam Loại kích thước
   * @returns Promise<{ data: Size[]; message: string }>
   */
  async getSizesByType(typeParam: string) {
    const type = resolveRouteCategoryType(typeParam);
    const sizes = await sizeRepository.findByType(type);
    return { data: sizes, message: SuccessVi.SIZES_BY_TYPE_RETRIEVED };
  },

  /**
   * Tạo kích thước
   * @param input Input
   * @returns Promise<{ data: Size; message: string; statusCode: number }>
   */
  async createSize(input: SizeCreateInput) {
    const size = await sizeRepository.create(input);
    return {
      data: size,
      message: SuccessVi.SIZE_CREATED,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật kích thước
   * @param id ID kích thước
   * @param input Input
   * @returns Promise<{ data: Size; message: string }>
   */
  async updateSize(id: string, input: SizeUpdateInput) {
    const existing = await sizeRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.SIZE_NOT_FOUND, 404);

    const size = await sizeRepository.update(id, {
      ...(input.value !== undefined && { value: input.value }),
      ...(input.description !== undefined && {
        description: input.description,
      }),
      ...(input.type !== undefined && { type: input.type }),
    });

    return { data: size, message: SuccessVi.SIZE_UPDATED };
  },

  /**
   * Xóa kích thước
   * @param id ID kích thước
   * @param deletedById ID người xóa
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteSize(id: string, deletedById: string) {
    const existing = await sizeRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.SIZE_NOT_FOUND, 404);

    await sizeRepository.softDelete(id, deletedById);
    return { data: null, message: SuccessVi.SIZE_DELETED };
  },

  /**
   * Khôi phục kích thước
   * @param id ID kích thước
   * @returns Promise<{ data: Size; message: string }>
   */
  async restoreSize(id: string) {
    const existing = await sizeRepository.findTrashedById(id);
    if (!existing) throw new AppError(ErrorVi.SIZE_NOT_FOUND_TRASH, 404);

    const size = await sizeRepository.restore(id);
    return { data: size, message: SuccessVi.SIZE_RESTORED };
  },
};
