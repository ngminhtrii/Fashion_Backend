import { Request, Response } from "express";
import {
  successResponse,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam, firstQueryString } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../common/utils/async-handler";
import { productService } from "../service/product/product.service";

export const getProducts = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await productService.getProducts(req.query, { skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
    );
  },
);

export const getDeletedProducts = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await productService.getDeletedProducts({ skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
    );
  },
);

export const getProductById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.getProductById(productId);
    successResponse(res, result.data, result.message);
  },
);

export const getProductBySlug = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const slug = readPathParam(req.params.slug, "slug");
    const result = await productService.getProductBySlug(slug);
    successResponse(res, result.data, result.message);
  },
);

export const createProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const files = req.files as
      | (Express.Multer.File & { path: string; filename: string })[]
      | undefined;
    const result = await productService.createProduct(req.body, files);
    successResponse(res, result.data, result.message, result.statusCode ?? 200);
  },
);

export const updateProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.updateProduct(productId, req.body);
    successResponse(res, result.data, result.message);
  },
);

export const deleteProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.deleteProduct(productId, req.user!.id);
    successResponse(res, result.data, result.message);
  },
);

export const restoreProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.restoreProduct(productId);
    successResponse(res, result.data, result.message);
  },
);

export const toggleProductStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.toggleProductStatus(
      productId,
      req.body.isActive,
    );
    successResponse(res, result.data, result.message);
  },
);

export const refreshProductStockStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.refreshProductStockStatus(productId);
    successResponse(res, result.data, result.message);
  },
);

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
    );
  },
);

export const deleteProductImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const imageId = readPathParam(req.params.imageId, "image id");
    const result = await productService.deleteProductImage(productId, imageId);
    successResponse(res, result.data, result.message);
  },
);
