import { Request, Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam, firstQueryString } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import type { SizeCategoryType } from "../common/constants/size.constants";
import { sizeService } from "../service/size.service";
import { sizeCreateSchema, sizeUpdateSchema } from "../dto/size/size.schemas";

const parseSizeTypeQuery = (
  raw: string | undefined,
): SizeCategoryType | undefined => {
  if (
    raw === "clothing" ||
    raw === "footwear" ||
    raw === "headwear" ||
    raw === "bag" ||
    raw === "belt"
  ) {
    return raw;
  }
  return undefined;
};

/**
 * Lấy danh sách kích thước
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getSizes = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await sizeService.getSizes(
      parseSizeTypeQuery(firstQueryString(req.query.type)),
      { skip, limit },
    );
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Lấy danh sách kích thước đã xóa
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getDeletedSizes = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await sizeService.getDeletedSizes({ skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Lấy kích thước theo ID
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getSizeById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "size id");
    const result = await sizeService.getSizeById(id);
    respondSuccess(res, result);
  },
);

/**
 * Lấy danh sách kích thước theo loại
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getSizesByType = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const typeParam = readPathParam(req.params.type, "category type");
    const result = await sizeService.getSizesByType(typeParam);
    respondSuccess(res, result);
  },
);

/**
 * Tạo kích thước
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const createSize = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = sizeCreateSchema.parse(req.body);
    const result = await sizeService.createSize(body);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật kích thước
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateSize = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "size id");
    const body = sizeUpdateSchema.parse(req.body);
    const result = await sizeService.updateSize(id, body);
    respondSuccess(res, result);
  },
);

/**
 * Xóa kích thước
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteSize = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "size id");
    const result = await sizeService.deleteSize(id, req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Khôi phục kích thước
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const restoreSize = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "size id");
    const result = await sizeService.restoreSize(id);
    respondSuccess(res, result);
  },
);
