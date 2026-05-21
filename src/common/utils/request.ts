import type { Request } from "express";
import { AppError } from "../../exceptions/app-error";

/**
 * Đọc tham số path
 * @param value - Value
 * @param fieldName - Field name
 * @returns Tham số path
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
 * @returns Chuỗi query đầu tiên
 */
export const firstQueryString = (raw: unknown): string | undefined => {
  if (typeof raw === "string") return raw;
  if (Array.isArray(raw) && typeof raw[0] === "string") return raw[0];
  return undefined;
};

/**
 * Xác định IP client
 * @param req - Request
 * @returns IP client
 */
export const resolveClientIp = (req: Request): string => {
  const forwarded = req.headers["x-forwarded-for"];
  const fromForwarded =
    typeof forwarded === "string"
      ? forwarded.split(",")[0]?.trim()
      : Array.isArray(forwarded)
        ? forwarded[0]?.split(",")[0]?.trim()
        : undefined;
  const rawIp =
    fromForwarded || req.ip || req.socket.remoteAddress || "127.0.0.1";
  if (rawIp === "::1" || rawIp === "0:0:0:0:0:0:0:1") return "127.0.0.1";
  if (rawIp.startsWith("::ffff:")) return rawIp.slice(7);
  return rawIp;
};
