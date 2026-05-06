import { Request, Response } from 'express';
import { successResponse, paginatedResponse, buildPagination } from '../common/utils/response';
import { getPaginationParams } from '../common/utils/pagination';
import { AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../common/utils/async-handler';
import { colorService } from '../service/color.service';
import { readPathParam } from '../common/utils/request';

export const getColors = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { page, limit, skip } = getPaginationParams(req);
  const result = await colorService.getColors({ skip, limit });
  paginatedResponse(res, result.data, buildPagination(page, limit, result.total));
});

export const getDeletedColors = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { page, limit, skip } = getPaginationParams(req);
  const result = await colorService.getDeletedColors({ skip, limit });
  paginatedResponse(res, result.data, buildPagination(page, limit, result.total));
});

export const getColorById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const colorId = readPathParam(req.params.id, 'color id');
  const result = await colorService.getColorById(colorId);
  successResponse(res, result.data, result.message);
});

export const createColor = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await colorService.createColor(req.body);
  successResponse(res, result.data, result.message, result.statusCode ?? 200);
});

export const updateColor = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const colorId = readPathParam(req.params.id, 'color id');
  const result = await colorService.updateColor(colorId, req.body);
  successResponse(res, result.data, result.message);
});

export const deleteColor = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const colorId = readPathParam(req.params.id, 'color id');
  const result = await colorService.deleteColor(colorId, req.user!.id);
  successResponse(res, result.data, result.message);
});

export const restoreColor = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const colorId = readPathParam(req.params.id, 'color id');
  const result = await colorService.restoreColor(colorId);
  successResponse(res, result.data, result.message);
});
