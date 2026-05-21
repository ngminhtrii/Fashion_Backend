import { Request, Response } from 'express';
import { respondSuccess, paginatedResponse, buildPagination } from '../common/utils/response';
import { getPaginationParams } from '../common/utils/pagination';
import { AuthRequest } from '../middleware/auth.middleware';
import { asyncHandler } from '../common/utils/async-handler';
import { categoryService } from '../service/category.service';
import { firstQueryString, readPathParam } from '../common/utils/request';
import { SuccessVi } from '../common/constants/success-messages.vi';

export const getCategories = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { page, limit, skip } = getPaginationParams(req);
  const result = await categoryService.getCategories(
    {
      isActive: firstQueryString(req.query.isActive),
      type: firstQueryString(req.query.type),
    },
    { skip, limit },
  );
  paginatedResponse(res, result.data, buildPagination(page, limit, result.total), SuccessVi.LIST_RETRIEVED);
});

export const getDeletedCategories = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const { page, limit, skip } = getPaginationParams(req);
  const result = await categoryService.getDeletedCategories({ skip, limit });
  paginatedResponse(res, result.data, buildPagination(page, limit, result.total), SuccessVi.LIST_RETRIEVED);
});

export const getCategoryById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.getCategoryById(categoryId);
  respondSuccess(res, result);
});

export const getCategoryBySlug = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const slug = readPathParam(req.params.slug, 'slug');
  const result = await categoryService.getCategoryBySlug(slug);
  respondSuccess(res, result);
});

export const createCategory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await categoryService.createCategory(req.body);
  respondSuccess(res, result);
});

export const updateCategory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.updateCategory(categoryId, req.body);
  respondSuccess(res, result);
});

export const deleteCategory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.deleteCategory(categoryId, req.user!.id);
  respondSuccess(res, result);
});

export const restoreCategory = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.restoreCategory(categoryId);
  respondSuccess(res, result);
});

export const toggleCategoryStatus = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const categoryId = readPathParam(req.params.id, 'category id');
  const result = await categoryService.toggleCategoryStatus(categoryId, req.body);
  respondSuccess(res, result);
});
