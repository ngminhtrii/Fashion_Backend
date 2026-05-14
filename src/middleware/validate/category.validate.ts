import { NextFunction, Request, Response } from "express";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { z, ZodError } from "zod";
import {
  CreateCategoryDto,
  ToggleCategoryStatusDto,
  UpdateCategoryDto,
} from "../../dto/category/category.dto";
import { firstQueryString } from "../../common/utils/request";

const mapValidationErrors = (errors: Awaited<ReturnType<typeof validate>>) =>
  errors.flatMap((error) =>
    Object.values(error.constraints ?? {}).map((message) => ({
      field: error.property,
      message,
    })),
  );

const validateCategoryDto =
  (
    dtoClass:
      | typeof CreateCategoryDto
      | typeof UpdateCategoryDto
      | typeof ToggleCategoryStatusDto,
    skipMissingProperties = false,
  ) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto = plainToInstance(dtoClass as never, req.body) as object;
      const errors = await validate(dto, { skipMissingProperties });

      if (errors.length > 0) {
        res.status(400).json({
          success: false,
          message: "Validation error",
          errors: mapValidationErrors(errors),
        });
        return;
      }

      req.body = dto;
      next();
    } catch (err) {
      next(err);
    }
  };

const getCategoriesQuerySchema = z.object({
  isActive: z.enum(["true", "false"]).optional(),
  type: z
    .enum(["clothing", "footwear", "headwear", "bag", "belt"])
    .optional(),
});

export const validateGetCategoriesQuery = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  try {
    const parsed = getCategoriesQuerySchema.parse({
      isActive: firstQueryString(req.query.isActive),
      type: firstQueryString(req.query.type),
    });
    req.query = { ...req.query, ...parsed } as Request["query"];
    next();
  } catch (err) {
    if (err instanceof ZodError) {
      res.status(400).json({
        success: false,
        message: "Validation error",
        errors: err.errors.map((e) => ({
          field: e.path.join("."),
          message: e.message,
        })),
      });
      return;
    }
    next(err);
  }
};

export const validateCreateCategory = validateCategoryDto(
  CreateCategoryDto,
  false,
);
export const validateUpdateCategory = validateCategoryDto(
  UpdateCategoryDto,
  true,
);
export const validateToggleCategoryStatus = validateCategoryDto(
  ToggleCategoryStatusDto,
  false,
);
