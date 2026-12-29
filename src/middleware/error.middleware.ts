import { Request, Response, NextFunction } from "express";
import multer from "multer";
import { ZodError, type ZodIssue } from "zod";
import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { env } from "../config/env";

/**
 * Interface cho lỗi DB có mã/code và metadata.
 */
interface DbError extends Error {
  code?: string;
  meta?: { target?: string[] };
}

const formatZodIssueMessage = (issue: ZodIssue): string => {
  const field = issue.path.length ? issue.path.join(".") : "dữ liệu";
  const label =
    field === "value"
      ? "Giá trị size"
      : field === "description"
        ? "Mô tả"
        : field === "type"
          ? "Loại danh mục"
          : field;

  switch (issue.code) {
    case "invalid_type":
      return `${label}: dữ liệu không đúng định dạng.`;
    case "too_small":
      return issue.message.includes("string")
        ? `${label}: ${issue.message}`
        : `${label}: quá ngắn hoặc thiếu.`;
    case "too_big":
      return `${label}: vượt quá độ dài cho phép.`;
    default:
      if (issue.message.startsWith("Expected")) {
        return `${label}: dữ liệu không hợp lệ.`;
      }
      return issue.message;
  }
};

/**
 * Middleware để xử lý lỗi
 */
export const errorMiddleware = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Dữ liệu không hợp lệ",
      errors: err.errors.map((e) => ({
        field: e.path.join("."),
        message: formatZodIssueMessage(e),
      })),
    });
    return;
  }

  const dbErr = err as DbError;
  if (dbErr.code === "P2002") {
    const fields = dbErr.meta?.target || [];
    res.status(409).json({
      success: false,
      message: `${fields.join(", ")} đã tồn tại`,
      errors: [],
    });
    return;
  }

  if (dbErr.code === "P2025") {
    res.status(404).json({
      success: false,
      message: "Không tìm thấy bản ghi",
      errors: [],
    });
    return;
  }

  if (err.name === "DbValidationError") {
    res.status(400).json({
      success: false,
      message: "Dữ liệu cung cấp không hợp lệ",
      errors: [],
    });
    return;
  }

  if (err instanceof AppError) {
    res
      .status(err.statusCode)
      .json({ success: false, message: err.message, errors: [] });
    return;
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? err.field === "importFile"
          ? ErrorMessages.PRODUCT_IMPORT_TOO_LARGE
          : err.field === "images"
            ? ErrorMessages.UPLOAD_IMAGE_TOO_LARGE
            : ErrorMessages.BRAND_LOGO_TOO_LARGE
        : err.code === "LIMIT_FILE_COUNT" && err.field === "images"
          ? ErrorMessages.REVIEW_IMAGE_LIMIT
          : err.code === "LIMIT_UNEXPECTED_FILE" ||
              err.code === "LIMIT_FILE_COUNT"
            ? ErrorMessages.BRAND_LOGO_UNEXPECTED_FIELD
            : err.message;
    res.status(400).json({ success: false, message, errors: [] });
    return;
  }

  if (
    err.message === ErrorMessages.BRAND_LOGO_INVALID_TYPE ||
    err.message === ErrorMessages.BRAND_LOGO_UNEXPECTED_FIELD ||
    err.message === ErrorMessages.UPLOAD_IMAGE_INVALID_TYPE ||
    err.message === ErrorMessages.PRODUCT_IMPORT_INVALID_FILE
  ) {
    res.status(400).json({ success: false, message: err.message, errors: [] });
    return;
  }

  const statusCode = (err as { statusCode?: number }).statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: env.isProduction
      ? "Đã xảy ra lỗi hệ thống, vui lòng thử lại sau"
      : err.message || "Lỗi máy chủ nội bộ",
    errors: [],
  });
};

/**
 * Middleware để xử lý lỗi 404
 */
export const notFoundMiddleware = (_req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: "Không tìm thấy đường dẫn API",
    errors: [],
  });
};
