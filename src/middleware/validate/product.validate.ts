import { NextFunction, Request, Response } from "express";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { z, ZodError, ZodType } from "zod";
import { validateBody } from "../validate.middleware";
import {
  CreateProductDto,
  UpdateProductDto,
} from "../../dto/product/product.dto";
import { buildValidationErrorBody } from "../../common/utils/validation-response.util";
import { ErrorMessages } from "../../common/constants/error-messages.vi";

const getProductsQuerySchema = z.object({
  category: z.string().optional(),
  categorySlug: z.string().optional(),
  brand: z.string().optional(),
  search: z.string().optional(),
  minPrice: z.string().optional(),
  maxPrice: z.string().optional(),
  stockStatus: z.enum(["in_stock", "low_stock", "out_of_stock"]).optional(),
  sort: z
    .enum(["price_asc", "price_desc", "newest", "rating", "best_selling"])
    .optional(),
  includeInactive: z.enum(["true", "false"]).optional(),
});

const toggleProductStatusSchema = z.object({
  isActive: z.boolean(),
});

const mapValidationError = (err: ZodError) =>
  err.errors.map((e) => ({
    field: e.path.join("."),
    message: e.message,
  }));

const validateProductDto =
  (
    dtoClass: typeof CreateProductDto | typeof UpdateProductDto,
    skipMissingProperties = false,
  ) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto = plainToInstance(dtoClass, req.body);
      const errors = await validate(dto, { skipMissingProperties });

      if (errors.length > 0) {
        res.status(400).json(buildValidationErrorBody(errors));
        return;
      }

      req.body = dto;
      next();
    } catch (err) {
      next(err);
    }
  };

const validateRequestQuery =
  <T>(schema: ZodType<T>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    try {
      req.query = schema.parse(req.query) as Request["query"];
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        const errors = mapValidationError(err);
        res.status(400).json({
          success: false,
          message: errors[0]?.message ?? ErrorMessages.VALIDATION,
          errors,
        });
        return;
      }
      next(err);
    }
  };

export const validateCreateProduct = validateProductDto(
  CreateProductDto,
  false,
);
export const validateUpdateProduct = validateProductDto(UpdateProductDto, true);
export const validateToggleProductStatus = validateBody(
  toggleProductStatusSchema,
);
export const validateGetProductsQuery = validateRequestQuery(
  getProductsQuerySchema,
);
