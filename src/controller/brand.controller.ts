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
import { SuccessMessages } from "../common/constants/success-messages.vi";

const parseIsActiveQuery = (raw: string | undefined): boolean | undefined => {
  if (raw === "true") {
    return true;
  }
  if (raw === "false") {
    return false;
  }
  return undefined;
};

/**
 * Lấy danh sách thương hiệu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getBrands = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await brandService.getBrands(
      { isActive: parseIsActiveQuery(firstQueryString(req.query.isActive)) },
      { skip, limit },
    );
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      SuccessMessages.LIST_RETRIEVED,
    );
  },
);

/**
 * Lấy danh sách thương hiệu đã xóa
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getDeletedBrands = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await brandService.getDeletedBrands({ skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Lấy thương hiệu theo ID
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getBrandById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.getBrandById(brandId);
    respondSuccess(res, result);
  },
);

/**
 * Tạo thương hiệu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const createBrand = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await brandService.createBrand(req.body);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật thương hiệu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateBrand = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.updateBrand(brandId, req.body);
    respondSuccess(res, result);
  },
);

/**
 * Tải logo thương hiệu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const uploadBrandLogo = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.uploadBrandLogo(brandId, req.file);
    respondSuccess(res, result);
  },
);

/**
 * Xóa logo thương hiệu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const removeBrandLogo = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.removeBrandLogo(brandId);
    respondSuccess(res, result);
  },
);

/**
 * Xóa thương hiệu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteBrand = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.deleteBrand(brandId, req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Khôi phục thương hiệu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const restoreBrand = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.restoreBrand(brandId);
    respondSuccess(res, result);
  },
);

/**
 * Bật/tắt trạng thái thương hiệu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const toggleBrandStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const brandId = readPathParam(req.params.id, "brand id");
    const result = await brandService.toggleBrandStatus(brandId, req.body);
    respondSuccess(res, result);
  },
);
