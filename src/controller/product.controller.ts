import { Request, Response } from "express";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam, firstQueryString } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../common/utils/async-handler";
import { productService } from "../service/product/product.service";
import { productCompareService } from "../service/product/product-compare.service";
import { productImportService } from "../service/product/product-import.service";
import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";

type ProductUploadFile = Express.Multer.File & {
  path: string;
  filename: string;
};

/**
 * Lấy danh sách sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getProducts = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await productService.getProducts(req.query, { skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Lấy thống kê cửa hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getStoreStats = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const result = await productService.getStoreStats();
    respondSuccess(res, result);
  },
);

/**
 * Lấy danh sách sản phẩm đã xóa
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getDeletedProducts = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await productService.getDeletedProducts({ skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Lấy sản phẩm theo ID
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getProductById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.getProductById(productId);
    respondSuccess(res, result);
  },
);

/**
 * Lấy sản phẩm theo slug
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const compareProducts = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await productCompareService.compare(
      firstQueryString(req.query.slugs),
    );
    respondSuccess(res, result);
  },
);

export const searchCompareProducts = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await productCompareService.searchCandidates({
      type: firstQueryString(req.query.type),
      q: firstQueryString(req.query.q),
      exclude: firstQueryString(req.query.exclude),
    });
    respondSuccess(res, result);
  },
);

export const getProductBySlug = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const slug = readPathParam(req.params.slug, "slug");
    const result = await productService.getProductBySlug(slug);
    respondSuccess(res, result);
  },
);

/**
 * Tạo sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const downloadProductImportTemplate = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const buffer = await productImportService.buildTemplate();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="mau-nhap-san-pham.xlsx"',
    );
    res.status(200).send(buffer);
  },
);

export const importProducts = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    if (!req.file?.buffer) {
      throw new AppError(ErrorMessages.PRODUCT_IMPORT_FILE_REQUIRED, 400);
    }
    const modeValue = String(req.body?.mode ?? req.query.mode ?? "preview");
    if (modeValue !== "preview" && modeValue !== "commit") {
      throw new AppError(ErrorMessages.PRODUCT_IMPORT_MODE_INVALID, 400);
    }
    const result = await productImportService.importFromBuffer(
      req.file.buffer,
      modeValue,
    );
    respondSuccess(res, result);
  },
);

export const createProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const files = req.files as ProductUploadFile[] | undefined;
    const result = await productService.createProduct(req.body, files);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.updateProduct(productId, req.body);
    respondSuccess(res, result);
  },
);

/**
 * Xóa sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.deleteProduct(productId, req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Khôi phục sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const restoreProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.restoreProduct(productId);
    respondSuccess(res, result);
  },
);

/**
 * Bật/tắt trạng thái sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const toggleProductStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.toggleProductStatus(
      productId,
      req.body.isActive,
    );
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật trạng thái kho hàng sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const refreshProductStockStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.refreshProductStockStatus(productId);
    respondSuccess(res, result);
  },
);

/**
 * Lấy đánh giá sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getProductReviews = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const { page, limit, skip } = getPaginationParams(req);
    const result = await productService.getProductReviews(
      productId,
      { rating: firstQueryString(req.query.rating) },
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
 * Xóa ảnh sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteProductImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const imageId = readPathParam(req.params.imageId, "image id");
    const result = await productService.deleteProductImage(productId, imageId);
    respondSuccess(res, result);
  },
);

/**
 * Tải ảnh sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const uploadProductImages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const files = req.files as ProductUploadFile[] | undefined;
    const result = await productService.uploadProductImages(productId, files);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật ảnh chính sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const setProductMainImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const imageId = readPathParam(req.params.imageId, "image id");
    const result = await productService.setProductMainImage(productId, imageId);
    respondSuccess(res, result);
  },
);

/**
 * Sắp xếp lại ảnh sản phẩm
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const reorderProductImages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.reorderProductImages(
      productId,
      req.body,
    );
    respondSuccess(res, result);
  },
);
