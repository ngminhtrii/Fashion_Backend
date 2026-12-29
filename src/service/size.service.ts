import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import type { SizeCreateInput } from "../dto/size/size.schemas";
import type { SizeUpdateInput } from "../dto/size/size.schemas";
import { sizeRepository } from "../repository/size.repository";

async function assertSizeValueAvailable(
  value: string,
  type: string,
  excludeId?: string,
) {
  if (await sizeRepository.findActiveByValueAndType(value, type, excludeId)) {
    throw new AppError(ErrorMessages.SIZE_VALUE_DUPLICATED, 409);
  }

  if (await sizeRepository.findTrashedByValueAndType(value, type, excludeId)) {
    throw new AppError(ErrorMessages.SIZE_VALUE_DUPLICATED_IN_TRASH, 409);
  }
}

export const sizeService = {
  /**
   * Lấy danh sách kích thước
   * @param type Loại kích thước
   * @param pagination Pagination
   * @returns Danh sách kích thước
   */
  async getSizes(
    type: string | undefined,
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
    return {
      data: sizes,
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Lấy danh sách kích thước đã xóa
   * @param pagination Pagination
   * @returns Danh sách kích thước đã xóa
   */
  async getDeletedSizes(pagination: { skip: number; limit: number }) {
    const [sizes, total] = await sizeRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return {
      data: sizes,
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Tìm kích thước theo ID
   * @param id ID kích thước
   * @returns Kích thước
   */
  async getSizeById(id: string) {
    const size = await sizeRepository.findActiveById(id);
    if (!size) {
      throw new AppError(ErrorMessages.SIZE_NOT_FOUND, 404);
    }

    return {
      data: size,
      message: SuccessMessages.SIZE_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Tìm kích thước theo loại
   * @param typeParam Loại kích thước
   * @returns Danh sách kích thước
   */
  async getSizesByType(typeParam: string) {
    const type = decodeURIComponent(typeParam).trim();
    if (!type) {
      throw new AppError(ErrorMessages.INVALID_CATEGORY_TYPE, 400);
    }

    try {
      const sizes = await sizeRepository.findByType(type);
      return {
        data: sizes,
        message: SuccessMessages.SIZES_BY_TYPE_RETRIEVED,
        statusCode: 200,
      };
    } catch {
      return {
        data: [],
        message: SuccessMessages.SIZES_BY_TYPE_RETRIEVED,
        statusCode: 200,
      };
    }
  },

  /**
   * Tạo kích thước
   * @param input Input
   * @returns Kích thước
   */
  async createSize(input: SizeCreateInput) {
    const type = input.type.trim();
    const value = input.value.trim();
    await assertSizeValueAvailable(value, type);

    const createdSize = await sizeRepository.create({
      value,
      type,
      description: input.description?.trim() || null,
    });
    return {
      data: createdSize,
      message: SuccessMessages.SIZE_CREATED_SUCCESSFULLY,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật kích thước
   * @param id ID kích thước
   * @param input Input
   * @returns Kích thước
   */
  async updateSize(id: string, input: SizeUpdateInput) {
    const size = await sizeRepository.findActiveById(id);
    if (!size) {
      throw new AppError(ErrorMessages.SIZE_NOT_FOUND, 404);
    }

    const nextValue = input.value ?? size.value;
    const nextType = input.type?.trim() ?? size.type;
    if (nextValue !== size.value || nextType !== size.type) {
      await assertSizeValueAvailable(nextValue, nextType, id);
    }

    const updatedSize = await sizeRepository.update(id, {
      ...(input.value !== undefined && { value: input.value.trim() }),
      ...(input.description !== undefined && {
        description: input.description?.trim() || null,
      }),
      ...(input.type !== undefined && { type: nextType }),
    });

    return {
      data: updatedSize,
      message: SuccessMessages.SIZE_UPDATED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Xóa kích thước
   * @param id ID kích thước
   * @param deletedById ID người xóa
   * @returns Kích thước đã xóa
   */
  async deleteSize(id: string, deletedById: string) {
    const size = await sizeRepository.findActiveById(id);
    if (!size) {
      throw new AppError(ErrorMessages.SIZE_NOT_FOUND, 404);
    }

    await sizeRepository.softDelete(id, deletedById);
    return {
      data: size,
      message: SuccessMessages.SIZE_DELETED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Khôi phục kích thước
   * @param id ID kích thước
   * @returns Kích thước đã khôi phục
   */
  async restoreSize(id: string) {
    const size = await sizeRepository.findTrashedById(id);
    if (!size) {
      throw new AppError(ErrorMessages.SIZE_NOT_FOUND_TRASH, 404);
    }

    if (await sizeRepository.findActiveByValueAndType(size.value, size.type)) {
      throw new AppError(ErrorMessages.SIZE_VALUE_DUPLICATED, 409);
    }

    const restoredSize = await sizeRepository.restore(id);
    return {
      data: restoredSize,
      message: SuccessMessages.SIZE_RESTORED_SUCCESSFULLY,
      statusCode: 200,
    };
  },
};
