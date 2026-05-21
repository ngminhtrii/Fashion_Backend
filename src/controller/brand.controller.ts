import { Request, Response } from "express";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { AuthRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../common/utils/async-handler";
import { brandService } from "../service/brand.service";
import { firstQueryString, readPathParam } from "../common/utils/request";
import { SuccessVi } from "../common/constants/success-messages.vi";

export const getBrands = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await brandService.getBrands(
      { isActive: firstQueryString(req.query.isActive) },
      { skip, limit },
    );
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      SuccessVi.LIST_RETRIEVED,
    );
  },
);

export const getDeletedBrands = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await brandService.getDeletedBrands({ skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      SuccessVi.LIST_RETRIEVED,
    );
  },
);

export const getBrandById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.getBrandById(brandId);
    respondSuccess(res, result);
  },
);

export const createBrand = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await brandService.createBrand(
      req.body,
      req.file as
        | (Express.Multer.File & { path: string; filename: string })
        | undefined,
    );
    respondSuccess(res, result);
  },
);

export const updateBrand = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.updateBrand(
      brandId,
      req.body,
      req.file as
        | (Express.Multer.File & { path: string; filename: string })
        | undefined,
    );
    respondSuccess(res, result);
  },
);

export const removeBrandLogo = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.removeBrandLogo(brandId);
    respondSuccess(res, result);
  },
);

export const deleteBrand = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.deleteBrand(brandId, req.user!.id);
    respondSuccess(res, result);
  },
);

export const restoreBrand = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.restoreBrand(brandId);
    respondSuccess(res, result);
  },
);

export const toggleBrandStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.toggleBrandStatus(brandId, req.body);
    respondSuccess(res, result);
  },
);
