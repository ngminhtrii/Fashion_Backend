import { Request, Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { variantService } from "../service/variant/variant.service";
import {
  variantCreateSchema,
  variantUpdateSchema,
  toggleVariantStatusSchema,
} from "../dto/variant/variant.schemas";

type VariantUploadFile = Express.Multer.File & {
  path: string;
  filename: string;
};

/**
 * Lấy danh sách biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getVariants = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await variantService.getVariants({ skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Lấy danh sách biến thể đã xóa
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getDeletedVariants = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await variantService.getDeletedVariants({ skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Lấy biến thể theo ID
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getVariantById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "variant id");
    const result = await variantService.getVariantById(id);
    respondSuccess(res, result);
  },
);

/**
 * Lấy biến thể theo sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getVariantsByProduct = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.productId, "product id");
    const result = await variantService.getVariantsByProduct(productId);
    respondSuccess(res, result);
  },
);

/**
 * Tạo biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const createVariant = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = variantCreateSchema.parse(req.body);
    const result = await variantService.createVariant(body);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateVariant = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "variant id");
    const body = variantUpdateSchema.parse(req.body);
    const result = await variantService.updateVariant(id, body);
    respondSuccess(res, result);
  },
);

/**
 * Xóa biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteVariant = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "variant id");
    const result = await variantService.deleteVariant(id, req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Khôi phục biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const restoreVariant = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "variant id");
    const result = await variantService.restoreVariant(id);
    respondSuccess(res, result);
  },
);

/**
 * Bật/tắt trạng thái biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const toggleVariantStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "variant id");
    const { isActive } = toggleVariantStatusSchema.parse(req.body);
    const result = await variantService.toggleVariantStatus(id, isActive);
    respondSuccess(res, result);
  },
);

/**
 * Tải ảnh biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const uploadVariantImages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "variant id");
    const files = req.files as VariantUploadFile[] | undefined;
    const result = await variantService.uploadVariantImages(id, files);
    respondSuccess(res, result);
  },
);

/**
 * Xóa ảnh biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteVariantImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "variant id");
    const imageId = readPathParam(req.params.imageId, "image id");
    const result = await variantService.deleteVariantImage(id, imageId);
    respondSuccess(res, result);
  },
);

/**
 * Đặt ảnh chính biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const setVariantMainImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "variant id");
    const imageId = readPathParam(req.params.imageId, "image id");
    const result = await variantService.setVariantMainImage(id, imageId);
    respondSuccess(res, result);
  },
);

/**
 * Sắp xếp lại ảnh biến thể
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const reorderVariantImages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "variant id");
    const result = await variantService.reorderVariantImages(id, req.body);
    respondSuccess(res, result);
  },
);
