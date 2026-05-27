import { AppError } from "../exceptions/app-error";
import { CreateColorDto, UpdateColorDto } from "../dto/color/color.dto";
import { toColorDto } from "../mapper/color.mapper";
import { colorRepository } from "../repository/color.repository";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import {
  buildColorCreateInput,
  buildColorUpdateInput,
} from "../common/utils/color-payload.util";

export const colorService = {
  /**
   * Lấy danh sách màu sắc
   * @param pagination - Thông tin phân trang
   * @returns Danh sách màu sắc
   */
  async getColors(pagination: { skip: number; limit: number }) {
    const [colors, total] = await colorRepository.listActive(
      pagination.skip,
      pagination.limit,
    );
    return {
      data: colors.map(toColorDto),
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Lấy danh sách màu sắc đã xóa
   * @param pagination - Thông tin phân trang
   * @returns Danh sách màu sắc đã xóa
   */
  async getDeletedColors(pagination: { skip: number; limit: number }) {
    const [colors, total] = await colorRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return {
      data: colors.map(toColorDto),
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Lấy màu sắc theo ID
   * @param id ID màu sắc
   * @returns Màu sắc đã lấy
   */
  async getColorById(id: string) {
    const color = await colorRepository.findActiveById(id);
    if (!color) {
      throw new AppError(ErrorMessages.COLOR_NOT_FOUND, 404);
    }
    return {
      data: toColorDto(color!),
      message: SuccessMessages.COLOR_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Tạo màu sắc
   * @param payload - Dữ liệu màu sắc
   * @returns Màu sắc đã tạo
   */
  async createColor(payload: CreateColorDto) {
    if (await colorRepository.findActiveByName(payload.name)) {
      throw new AppError(ErrorMessages.COLOR_NAME_DUPLICATED, 409);
    }

    if (await colorRepository.findTrashedByName(payload.name)) {
      throw new AppError(ErrorMessages.COLOR_NAME_DUPLICATED_IN_TRASH, 409);
    }

    const color = await colorRepository.create(buildColorCreateInput(payload));
    return {
      data: toColorDto(color!),
      message: SuccessMessages.COLOR_CREATED_SUCCESSFULLY,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật màu sắc
   * @param id ID màu sắc
   * @param payload Payload
   * @returns Màu sắc đã cập nhật
   */
  async updateColor(id: string, payload: UpdateColorDto) {
    const color = await colorRepository.findActiveById(id);
    if (!color) {
      throw new AppError(ErrorMessages.COLOR_NOT_FOUND, 404);
    }

    if (await colorRepository.findActiveByName(payload.name)) {
      throw new AppError(ErrorMessages.COLOR_NAME_DUPLICATED, 409);
    }

    if (await colorRepository.findTrashedByName(payload.name)) {
      throw new AppError(ErrorMessages.COLOR_NAME_DUPLICATED_IN_TRASH, 409);
    }

    const updatedColor = await colorRepository.update(
      id,
      buildColorUpdateInput(color, payload),
    );
    return {
      data: toColorDto(updatedColor!),
      message: SuccessMessages.COLOR_UPDATED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Xóa màu sắc
   * @param id ID màu sắc
   * @param deletedById ID người xóa
   * @returns Màu sắc đã xóa
   */
  async deleteColor(id: string, deletedById: string) {
    const color = await colorRepository.findActiveById(id);
    if (!color) {
      throw new AppError(ErrorMessages.COLOR_NOT_FOUND, 404);
    }
    await colorRepository.softDelete(id, deletedById);
    return {
      data: null,
      message: SuccessMessages.COLOR_DELETED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Khôi phục màu sắc
   * @param id ID màu sắc
   * @returns Màu sắc đã khôi phục
   */
  async restoreColor(id: string) {
    const color = await colorRepository.findTrashedById(id);
    if (!color) {
      throw new AppError(ErrorMessages.COLOR_NOT_FOUND_IN_TRASH, 404);
    }
    const restoredColor = await colorRepository.restore(id);
    return {
      data: toColorDto(restoredColor!),
      message: SuccessMessages.COLOR_RESTORED_SUCCESSFULLY,
      statusCode: 200,
    };
  },
};
