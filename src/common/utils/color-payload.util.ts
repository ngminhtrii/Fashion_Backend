import {
  ColorType as PrismaColorType,
  type Color,
  type Prisma,
} from "@prisma/client";
import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../constants/error-messages.vi";
import {
  ColorTypeDto,
  CreateColorDto,
  UpdateColorDto,
} from "../../dto/color/color.dto";

const HALF_COLOR_MIN_LENGTH = 2;

export const resolveColorType = (type?: ColorTypeDto): PrismaColorType =>
  (type ?? ColorTypeDto.solid) as PrismaColorType;

const isHalfColorType = (type: PrismaColorType): boolean => type === "half";

/**
 * Chuẩn hóa code/colors theo type trước khi ghi vào database
 * @param type - Loại màu
 * @param input - Mã màu và danh sách mã màu
 * @returns Mã màu và danh sách mã màu đã chuẩn hóa
 */
export const normalizeColorStorageFields = (
  type: PrismaColorType,
  input: { code?: string | null; colors?: string[] },
): { code: string | null; colors: string[] } => {
  if (isHalfColorType(type)) {
    const colors = input.colors ?? [];
    if (colors.length < HALF_COLOR_MIN_LENGTH) {
      throw new AppError(ErrorMessages.COLOR_HALF_REQUIRES_COLORS, 400);
    }
    return { code: null, colors };
  }

  const code = input.code?.trim() ?? "";
  if (!code) {
    throw new AppError(ErrorMessages.COLOR_SOLID_REQUIRES_CODE, 400);
  }
  return { code, colors: [] };
};

/**
 * Xây dựng dữ liệu để tạo màu sắc
 * @param payload - Dữ liệu màu sắc
 * @returns Dữ liệu để tạo màu sắc
 */
export const buildColorCreateInput = (
  payload: CreateColorDto,
): Prisma.ColorCreateInput => {
  const type = resolveColorType(payload.type);
  const { code, colors } = normalizeColorStorageFields(type, {
    code: payload.code,
    colors: payload.colors,
  });
  return { name: payload.name, type, code, colors };
};

/**
 * Xây dựng dữ liệu để cập nhật màu sắc
 * @param existing - Dữ liệu màu sắc hiện có
 * @param payload - Dữ liệu màu sắc cập nhật
 * @returns Dữ liệu để cập nhật màu sắc
 */
export const buildColorUpdateInput = (
  color: Pick<Color, "name" | "code" | "colors" | "type">,
  payload: UpdateColorDto,
): Prisma.ColorUpdateInput => {
  const type = resolveColorType(payload.type ?? (color.type as ColorTypeDto));
  const typeChanged = payload.type !== undefined && payload.type !== color.type;

  const patch: Prisma.ColorUpdateInput = {};
  if (payload.name !== undefined) {
    patch.name = payload.name;
  }

  const storageTouched =
    typeChanged ||
    payload.type !== undefined ||
    payload.code !== undefined ||
    payload.colors !== undefined;

  if (!storageTouched) {
    return patch;
  }

  patch.type = type;

  if (isHalfColorType(type)) {
    const colors = payload.colors ?? (typeChanged ? undefined : color.colors);
    const normalized = normalizeColorStorageFields(type, { colors });
    patch.code = normalized.code;
    patch.colors = normalized.colors;
    return patch;
  }

  const code =
    payload.code !== undefined ? payload.code : typeChanged ? null : color.code;
  const normalized = normalizeColorStorageFields(type, { code });
  patch.code = normalized.code;
  patch.colors = normalized.colors;
  return patch;
};
