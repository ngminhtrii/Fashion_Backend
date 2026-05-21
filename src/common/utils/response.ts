import { Response } from "express";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export type SuccessPayload<T = unknown> = {
  data: T;
  message: string;
  statusCode?: number;
};

export const successResponse = (
  res: Response,
  data: unknown,
  message: string,
  statusCode = 200,
): Response => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

export const respondSuccess = <T>(
  res: Response,
  payload: SuccessPayload<T>,
  overrides?: Partial<Pick<SuccessPayload<T>, "statusCode" | "message">>,
): Response => {
  return successResponse(
    res,
    payload.data,
    overrides?.message ?? payload.message,
    overrides?.statusCode ?? payload.statusCode ?? 200,
  );
};

export type DashboardPayload = {
  message: string;
  statusCode?: number;
} & Record<string, unknown>;

export const respondDashboard = (
  res: Response,
  payload: DashboardPayload,
): Response => {
  const { message, statusCode = 200, ...rest } = payload;
  return res.status(statusCode).json({ success: true, message, ...rest });
};

export type AdminPayload = {
  message: string;
  statusCode?: number;
} & Record<string, unknown>;

export const respondAdmin = (
  res: Response,
  payload: AdminPayload,
): Response => {
  const { message, statusCode = 200, ...rest } = payload;
  return res.status(statusCode).json({ success: true, message, ...rest });
};

export const paginatedResponse = (
  res: Response,
  data: unknown[],
  pagination: PaginationMeta,
  message: string,
): Response => {
  return res.status(200).json({
    success: true,
    message,
    data,
    pagination,
  });
};

export const errorResponse = (
  res: Response,
  message: string,
  statusCode = 400,
  errors: unknown[] = [],
): Response => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors,
  });
};

export const buildPagination = (
  page: number,
  limit: number,
  total: number,
): PaginationMeta => {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
};
