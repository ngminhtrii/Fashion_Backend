import { NextFunction, Request, Response } from "express";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { z, ZodError } from "zod";
import {
  CreateBrandRequest,
  ToggleBrandStatusRequest,
  UpdateBrandRequest,
} from "../../dto/brand/request";
import { firstQueryString } from "../../common/utils/request";
import { buildValidationErrorBody } from "../../common/utils/validation-response.util";
import { ErrorMessages } from "../../common/constants/error-messages.vi";

const validateBrandRequest =
  (
    RequestClass:
      | typeof CreateBrandRequest
      | typeof UpdateBrandRequest
      | typeof ToggleBrandStatusRequest,
    skipMissingProperties = false,
  ) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto = plainToInstance(RequestClass as never, req.body) as object;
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

const getBrandsQuerySchema = z.object({
  isActive: z.enum(["true", "false"]).optional(),
});

export const validateGetBrandsQuery = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  try {
    const parsed = getBrandsQuerySchema.parse({
      isActive: firstQueryString(req.query.isActive),
    });
    req.query = parsed as Request["query"];
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      const errors = err.errors.map((e) => ({
        field: e.path.join("."),
        message: e.message,
      }));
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

export const validateCreateBrand = validateBrandRequest(CreateBrandRequest, false);
export const validateUpdateBrand = validateBrandRequest(UpdateBrandRequest, true);
export const validateToggleBrandStatus = validateBrandRequest(
  ToggleBrandStatusRequest,
  false,
);
