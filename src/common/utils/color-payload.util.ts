import type { ColorType } from "../constants/domain-values";
import { AppError } from "../../exceptions/app-error";
import { ErrorMessages } from "../constants/error-messages.vi";
import {
  ColorTypeDto,
  CreateColorDto,
  UpdateColorDto,
} from "../../dto/color/color.dto";

type ColorCreateInput = {
  name: string;
  type: string;
  code: string | null;
  colors: string[];
};

type ColorUpdateInput = Partial<ColorCreateInput>;

const HALF_COLOR_MIN_LENGTH = 2;

export const resolveColorType = (type?: ColorTypeDto): ColorType =>
  (type ?? ColorTypeDto.solid) as ColorType;

const isHalfColorType = (type: ColorType): boolean => type === "half";

/**
 * Chuẩn hóa code/colors theo type trước khi ghi vào database
 */
export const normalizeColorStorageFields = (
  type: ColorType,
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
 */
export const buildColorCreateInput = (
  payload: CreateColorDto,
): ColorCreateInput => {
  const type = resolveColorType(payload.type);
  const { code, colors } = normalizeColorStorageFields(type, {
    code: payload.code,
    colors: payload.colors,
  });
  return { name: payload.name, type, code, colors };
};

/**
 * Xây dựng dữ liệu để cập nhật màu sắc
 */
export const buildColorUpdateInput = (
  color: Pick<{ name: string; code: string | null; colors: string[] | null; type: string }, "name" | "code" | "colors" | "type">,
  payload: UpdateColorDto,
): ColorUpdateInput => {
  const type = resolveColorType(payload.type ?? (color.type as ColorTypeDto));
  const typeChanged = payload.type !== undefined && payload.type !== color.type;

  const patch: ColorUpdateInput = {};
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
    const colors = payload.colors ?? (typeChanged ? undefined : (color.colors ?? undefined));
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
