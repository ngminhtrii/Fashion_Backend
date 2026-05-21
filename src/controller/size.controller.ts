import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { CategoryType as PrismaCategoryType } from "@prisma/client";
import prisma from "../config/database";
import { resolveSizeCategoryType } from "../common/utils/category-type.util";
import {
  successResponse,
  errorResponse,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { ErrorVi } from "../common/constants/error-messages.vi";
import { SuccessVi } from "../common/constants/success-messages.vi";

const CATEGORY_TYPES = [
  "clothing",
  "footwear",
  "headwear",
  "bag",
  "belt",
] as const satisfies readonly PrismaCategoryType[];
type RouteCategoryType = (typeof CATEGORY_TYPES)[number];

/**
 * Lấy danh sách kích thước
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getSizes = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const type = req.query.type as RouteCategoryType | undefined;

    const where = { deletedAt: null, ...(type && { type }) };

    const [sizes, total] = await Promise.all([
      prisma.size.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ type: "asc" }, { value: "asc" }],
      }),
      prisma.size.count({ where }),
    ]);

    paginatedResponse(
      res,
      sizes,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách kích thước đã xóa
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getDeletedSizes = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);

    const [sizes, total] = await Promise.all([
      prisma.size.findMany({
        where: { deletedAt: { not: null } },
        skip,
        take: limit,
        orderBy: { deletedAt: "desc" },
      }),
      prisma.size.count({ where: { deletedAt: { not: null } } }),
    ]);

    paginatedResponse(
      res,
      sizes,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy kích thước theo ID
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getSizeById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const size = await prisma.size.findFirst({
      where: { id: readPathParam(req.params.id, "size id"), deletedAt: null },
    });
    if (!size) {
      errorResponse(res, ErrorVi.SIZE_NOT_FOUND, 404);
      return;
    }
    successResponse(res, size, "Size retrieved");
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách kích thước theo loại
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getSizesByType = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const typeRaw = decodeURIComponent(
      readPathParam(req.params.type, "category type"),
    );
    const type =
      resolveSizeCategoryType(typeRaw) ??
      (CATEGORY_TYPES.includes(typeRaw as RouteCategoryType)
        ? (typeRaw as PrismaCategoryType)
        : null);
    if (!type) {
      errorResponse(res, ErrorVi.INVALID_CATEGORY_TYPE, 400);
      return;
    }

    const sizes = await prisma.size.findMany({
      where: { type, deletedAt: null },
      orderBy: { value: "asc" },
    });

    successResponse(res, sizes, "Sizes retrieved");
  } catch (err) {
    next(err);
  }
};

const sizeSchema = z.object({
  value: z.number().int().min(1),
  description: z.string().max(200).optional(),
  type: z.enum(CATEGORY_TYPES),
});

/**
 * Tạo kích thước
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const createSize = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const data = sizeSchema.parse(req.body);
    const size = await prisma.size.create({ data });
    successResponse(res, size, "Size created", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Cập nhật kích thước
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const updateSize = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "size id");
    const data = sizeSchema.partial().parse(req.body);

    const existing = await prisma.size.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.SIZE_NOT_FOUND, 404);
      return;
    }

    const size = await prisma.size.update({
      where: { id },
      data: {
        ...(data.value !== undefined && { value: data.value }),
        ...(data.description !== undefined && {
          description: data.description,
        }),
        ...(data.type !== undefined && { type: data.type }),
      },
    });
    successResponse(res, size, "Size updated");
  } catch (err) {
    next(err);
  }
};

/**
 * Xóa kích thước
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const deleteSize = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "size id");
    const existing = await prisma.size.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.SIZE_NOT_FOUND, 404);
      return;
    }

    await prisma.size.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: req.user!.id },
    });
    successResponse(res, null, "Size deleted");
  } catch (err) {
    next(err);
  }
};

/**
 * Khôi phục kích thước
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const restoreSize = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "size id");
    const existing = await prisma.size.findFirst({
      where: { id, deletedAt: { not: null } },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.SIZE_NOT_FOUND_TRASH, 404);
      return;
    }

    const size = await prisma.size.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
    successResponse(res, size, "Size restored");
  } catch (err) {
    next(err);
  }
};
