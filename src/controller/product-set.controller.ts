import { Request, Response } from "express";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { AuthRequest } from "../middleware/auth.middleware";
import { asyncHandler } from "../common/utils/async-handler";
import { firstQueryString, readPathParam } from "../common/utils/request";
import { productSetService } from "../service/product-set/product-set.service";
import { SuccessMessages } from "../common/constants/success-messages.vi";

const parseIsActiveQuery = (raw: string | undefined): boolean | undefined => {
  if (raw === "true") return true;
  if (raw === "false") return false;
  return undefined;
};

export const listProductSets = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await productSetService.listSets(
      {
        isActive: parseIsActiveQuery(firstQueryString(req.query.isActive)),
        saleStatus: firstQueryString(req.query.saleStatus),
      },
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

export const getProductSetById = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const setId = readPathParam(req.params.id, "product set id");
    const result = await productSetService.getById(setId);
    respondSuccess(res, result);
  },
);

export const getProductSetBySlug = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const slug = readPathParam(req.params.slug, "product set slug");
    const result = await productSetService.getBySlug(slug, {
      requireActive: true,
    });
    respondSuccess(res, result);
  },
);

export const listProductSetsByProduct = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.productId, "product id");
    const result = await productSetService.listByProductId(productId);
    respondSuccess(res, result);
  },
);

export const createProductSet = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await productSetService.createSet(req.body);
    respondSuccess(res, result);
  },
);

export const updateProductSet = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const setId = readPathParam(req.params.id, "product set id");
    const result = await productSetService.updateSet(setId, req.body);
    respondSuccess(res, result);
  },
);

export const deleteProductSet = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const setId = readPathParam(req.params.id, "product set id");
    const result = await productSetService.deleteSet(
      setId,
      req.user!.id,
    );
    respondSuccess(res, result);
  },
);

export const toggleProductSetStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const setId = readPathParam(req.params.id, "product set id");
    const result = await productSetService.toggleStatus(
      setId,
      req.body.saleStatus,
    );
    respondSuccess(res, result);
  },
);

export const listProductSetImages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const setId = readPathParam(req.params.id, "product set id");
    const result = await productSetService.listImages(setId);
    respondSuccess(res, result);
  },
);

export const uploadProductSetImages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const setId = readPathParam(req.params.id, "product set id");
    const files = req.files as Express.Multer.File[] | undefined;
    const result = await productSetService.uploadImages(setId, files);
    respondSuccess(res, result);
  },
);

export const deleteProductSetImage = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const setId = readPathParam(req.params.id, "product set id");
    const imageId = readPathParam(req.params.imageId, "image id");
    const result = await productSetService.deleteUploadImage(setId, imageId);
    respondSuccess(res, result);
  },
);

export const updateProductSetImageVisibility = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const setId = readPathParam(req.params.id, "product set id");
    const result = await productSetService.updateImageVisibility(
      setId,
      req.body.items,
    );
    respondSuccess(res, result);
  },
);

export const syncProductSetImages = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const setId = readPathParam(req.params.id, "product set id");
    const result = await productSetService.syncImagesFromProducts(setId);
    respondSuccess(res, result);
  },
);
