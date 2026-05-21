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
import { SuccessVi } from "../common/constants/success-messages.vi";

export const getProducts = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await productService.getProducts(req.query, { skip, limit });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      SuccessVi.LIST_RETRIEVED,
    );
  },
);

export const getStoreStats = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const result = await productService.getStoreStats();
    respondSuccess(res, result);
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
      SuccessVi.LIST_RETRIEVED,
    );
  },
);

export const getProductById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.getProductById(productId);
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

export const createProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const files = req.files as
      | (Express.Multer.File & { path: string; filename: string })[]
      | undefined;
    const result = await productService.createProduct(req.body, files);
    respondSuccess(res, result);
  },
);

export const updateProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.updateProduct(productId, req.body);
    respondSuccess(res, result);
  },
);

export const deleteProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.deleteProduct(productId, req.user!.id);
    respondSuccess(res, result);
  },
);

export const restoreProduct = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.restoreProduct(productId);
    respondSuccess(res, result);
  },
);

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

export const refreshProductStockStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const result = await productService.refreshProductStockStatus(productId);
    respondSuccess(res, result);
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
      SuccessVi.LIST_RETRIEVED,
    );
  },
);

export const deleteProductImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const imageId = readPathParam(req.params.imageId, "image id");
    const result = await productService.deleteProductImage(productId, imageId);
    respondSuccess(res, result);
  },
);

export const uploadProductImages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const files = req.files as
      | (Express.Multer.File & { path: string; filename: string })[]
      | undefined;
    const result = await productService.uploadProductImages(productId, files);
    respondSuccess(res, result);
  },
);

export const setProductMainImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const imageId = readPathParam(req.params.imageId, "image id");
    const result = await productService.setProductMainImage(productId, imageId);
    respondSuccess(res, result);
  },
);

export const reorderProductImages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.id, "product id");
    const rawOrders = Array.isArray(req.body)
      ? req.body
      : Array.isArray(req.body?.imageOrders)
        ? req.body.imageOrders
        : [];

    const imageOrders = rawOrders
      .map((item: { _id?: string; id?: string; displayOrder?: number }) => ({
        id: item._id || item.id || "",
        displayOrder: Number(item.displayOrder),
      }))
      .filter(
        (item: { id: string; displayOrder: number }) =>
          item.id && Number.isFinite(item.displayOrder),
      );

    const result = await productService.reorderProductImages(
      productId,
      imageOrders,
    );
    respondSuccess(res, result);
  },
);
