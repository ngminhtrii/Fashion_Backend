import { Request, Response } from "express";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { AuthRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../common/utils/async-handler";
import { colorService } from "../service/color.service";
import { readPathParam } from "../common/utils/request";
import { SuccessMessages } from "../common/constants/success-messages.vi";

/**
 * Lấy danh sách màu sắc
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getColors = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await colorService.getColors({ skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      SuccessMessages.LIST_RETRIEVED,
    );
  },
);

/**
 * Lấy danh sách màu sắc đã xóa
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getDeletedColors = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await colorService.getDeletedColors({ skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      SuccessMessages.LIST_RETRIEVED,
    );
  },
);

/**
 * Lấy màu sắc theo ID
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getColorById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const colorId = readPathParam(req.params.id, "color id");
    const result = await colorService.getColorById(colorId);
    respondSuccess(res, result);
  },
);

/**
 * Tạo màu sắc
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const createColor = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await colorService.createColor(req.body);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật màu sắc
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateColor = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const colorId = readPathParam(req.params.id, "color id");
    const result = await colorService.updateColor(colorId, req.body);
    respondSuccess(res, result);
  },
);

/**
 * Xóa màu sắc
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteColor = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const colorId = readPathParam(req.params.id, "color id");
    const result = await colorService.deleteColor(colorId, req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Khôi phục màu sắc
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const restoreColor = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const colorId = readPathParam(req.params.id, "color id");
    const result = await colorService.restoreColor(colorId);
    respondSuccess(res, result);
  },
);
