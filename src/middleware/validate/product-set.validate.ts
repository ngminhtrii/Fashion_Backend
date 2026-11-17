import { NextFunction, Request, Response } from "express";
import { ZodError, type ZodSchema } from "zod";
import {
  createProductSetSchema,
  listProductSetsQuerySchema,
  toggleProductSetStatusSchema,
  updateProductSetImageVisibilitySchema,
  updateProductSetSchema,
} from "../../dto/product-set/product-set.schemas";
import { firstQueryString } from "../../common/utils/request";
import { ErrorMessages } from "../../common/constants/error-messages.vi";

const respondZodError = (res: Response, err: ZodError): void => {
  const errors = err.errors.map((e) => ({
    field: e.path.join("."),
    message: e.message,
  }));
  res.status(400).json({
    success: false,
    message: errors[0]?.message ?? ErrorMessages.VALIDATION,
    errors,
  });
};

const validateBody =
  (schema: ZodSchema) =>
  (req: Request, res: Response, next: NextFunction): void => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        respondZodError(res, err);
        return;
      }
      next(err);
    }
  };

export const validateCreateProductSet = validateBody(createProductSetSchema);
export const validateUpdateProductSet = validateBody(updateProductSetSchema);
export const validateToggleProductSetStatus = validateBody(
  toggleProductSetStatusSchema,
);
export const validateUpdateProductSetImageVisibility = validateBody(
  updateProductSetImageVisibilitySchema,
);

export const validateListProductSetsQuery = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  try {
    const parsed = listProductSetsQuerySchema.parse({
      isActive: firstQueryString(req.query.isActive),
      saleStatus: firstQueryString(req.query.saleStatus),
    });
    req.query = parsed as Request["query"];
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      respondZodError(res, err);
      return;
    }
    next(err);
  }
};
