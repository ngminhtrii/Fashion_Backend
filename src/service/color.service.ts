import { ColorType as PrismaColorType } from "@prisma/client";
import { AppError } from "../exceptions/app-error";
import {
  ColorTypeDto,
  CreateColorDto,
  UpdateColorDto,
} from "../dto/color/color.dto";
import { toColorDto } from "../mapper/color.mapper";
import { colorRepository } from "../repository/color.repository";
import { ErrorMessages } from "../common/constants/error-messages.vi";

export const colorService = {
  /**
   * Lấy danh sách màu sắc
   * @param pagination Pagination
   * @returns Promise<{ data: ColorDto[]; total: number; message: string }>
   */
  async getColors(pagination: { skip: number; limit: number }) {
    const [colors, total] = await colorRepository.listActive(
      pagination.skip,
      pagination.limit,
    );
    return { data: colors.map(toColorDto), total };
  },

  /**
   * Lấy danh sách màu sắc đã xóa
   * @param pagination Pagination
   * @returns Promise<{ data: ColorDto[]; total: number; message: string }>
   */
  async getDeletedColors(pagination: { skip: number; limit: number }) {
    const [colors, total] = await colorRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return { data: colors.map(toColorDto), total };
  },

  /**
   * Lấy màu sắc theo ID
   * @param id ID màu sắc
   * @returns Promise<{ data: ColorDto; message: string }>
   */
  async getColorById(id: string) {
    const color = await colorRepository.findActiveById(id);
    if (!color) throw new AppError(ErrorMessages.COLOR_NOT_FOUND, 404);
    return { data: toColorDto(color), message: "Đã lấy màu sắc thành công" };
  },

  /**
   * Tạo màu sắc
   * @param payload Payload
   * @returns Promise<{ data: ColorDto; message: string; statusCode: number }>
   */
  async createColor(payload: CreateColorDto) {
    const type = (payload.type ?? ColorTypeDto.solid) as PrismaColorType;
    const data =
      type === "half"
        ? {
            name: payload.name,
            type,
            colors: payload.colors ?? [],
            code: null,
          }
        : {
            name: payload.name,
            type,
            code: payload.code ?? null,
            colors: [] as string[],
          };
    const color = await colorRepository.create(data);
    return {
      data: toColorDto(color),
      message: "Đã tạo màu sắc thành công",
      statusCode: 201,
    };
  },

  /**
   * Cập nhật màu sắc
   * @param id ID màu sắc
   * @param payload Payload
   * @returns Promise<{ data: ColorDto; message: string }>
   */
  async updateColor(id: string, payload: UpdateColorDto) {
    const existing = await colorRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorMessages.COLOR_NOT_FOUND, 404);
    const color = await colorRepository.update(id, {
      ...(payload.name !== undefined && { name: payload.name }),
      ...(payload.code !== undefined && { code: payload.code }),
      ...(payload.colors !== undefined && { colors: payload.colors }),
      ...(payload.type !== undefined && {
        type: payload.type as PrismaColorType,
      }),
    });
    return {
      data: toColorDto(color),
      message: "Đã cập nhật màu sắc thành công",
    };
  },

  /**
   * Xóa màu sắc
   * @param id ID màu sắc
   * @param deletedById ID người xóa
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteColor(id: string, deletedById: string) {
    const existing = await colorRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorMessages.COLOR_NOT_FOUND, 404);
    await colorRepository.softDelete(id, deletedById);
    return { data: null, message: "Đã xóa màu sắc thành công" };
  },

  /**
   * Khôi phục màu sắc
   * @param id ID màu sắc
   * @returns Promise<{ data: ColorDto; message: string }>
   */
  async restoreColor(id: string) {
    const existing = await colorRepository.findTrashedById(id);
    if (!existing) throw new AppError(ErrorMessages.COLOR_NOT_FOUND_TRASH, 404);
    const color = await colorRepository.restore(id);
    return {
      data: toColorDto(color),
      message: "Đã khôi phục màu sắc thành công",
    };
  },
};
