import { Request, Response, NextFunction } from "express";
import multer from "multer";
import { ZodError } from "zod";
import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { env } from "../config/env";

/**
 * Interface để xử lý lỗi Prisma
 */
interface PrismaError extends Error {
  code?: string;
  meta?: { target?: string[] };
}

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
        message: e.message,
      })),
    });
    return;
  }

  const prismaErr = err as PrismaError;
  if (prismaErr.code === "P2002") {
    const fields = prismaErr.meta?.target || [];
    res.status(409).json({
      success: false,
      message: `${fields.join(", ")} đã tồn tại`,
      errors: [],
    });
    return;
  }

  if (prismaErr.code === "P2025") {
    res.status(404).json({
      success: false,
      message: "Không tìm thấy bản ghi",
      errors: [],
    });
    return;
  }

  if (err.name === "PrismaClientValidationError") {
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
        ? ErrorMessages.BRAND_LOGO_TOO_LARGE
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
    err.message === ErrorMessages.UPLOAD_IMAGE_INVALID_TYPE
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
