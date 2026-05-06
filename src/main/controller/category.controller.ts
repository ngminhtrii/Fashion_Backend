import { Request, Response } from 'express';
import { successResponse, paginatedResponse, buildPagination } from '../util/response';
import { getPaginationParams } from '../util/pagination';
import { AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../util/async-handler';
import { categoryService } from '../service/category.service';
import { readPathParam } from '../util/request';

export const getCategories = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { page, limit, skip } = getPaginationParams(req);
  const result = await categoryService.getCategories(req.query as { isActive?: string; type?: string }, { skip, limit });
  paginatedResponse(res, result.data, buildPagination(page, limit, result.total));
});

export const getDeletedCategories = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { page, limit, skip } = getPaginationParams(req);
  const result = await categoryService.getDeletedCategories({ skip, limit });
  paginatedResponse(res, result.data, buildPagination(page, limit, result.total));
});

export const getCategoryById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.getCategoryById(categoryId);
  successResponse(res, result.data, result.message);
});

export const createCategory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await categoryService.createCategory(req.body);
  successResponse(res, result.data, result.message, result.statusCode ?? 200);
});

export const updateCategory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.updateCategory(categoryId, req.body);
  successResponse(res, result.data, result.message);
});

export const deleteCategory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.deleteCategory(categoryId, req.user!.id);
  successResponse(res, result.data, result.message);
});

export const restoreCategory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.restoreCategory(categoryId);
  successResponse(res, result.data, result.message);
});

export const toggleCategoryStatus = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.toggleCategoryStatus(categoryId, req.body);
  successResponse(res, result.data, result.message);
});
