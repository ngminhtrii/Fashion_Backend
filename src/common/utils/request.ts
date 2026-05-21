import { AppError } from "../../exceptions/app-error";

/**
 * Đọc tham số path
 * @param value - Value
 * @param fieldName - Field name
 * @returns string
 */
export const readPathParam = (
  value: string | string[] | undefined,
  fieldName: string,
): string => {
  if (!value || Array.isArray(value)) {
    throw new AppError(`Tham số ${fieldName} không hợp lệ`, 400);
  }
  return value;
};

/**
 * Lấy chuỗi query đầu tiên
 * @param raw - Raw query
 * @returns string | undefined
 */
export const firstQueryString = (raw: unknown): string | undefined => {
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw) && typeof raw[0] === "string") return raw[0];
  return undefined;
};
