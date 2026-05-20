import { NextFunction, Request, Response } from "express";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { z, ZodError } from "zod";
import {
  CreateBrandDto,
  ToggleBrandStatusDto,
  UpdateBrandDto,
} from "../../dto/brand/brand.dto";
import { firstQueryString } from "../../common/utils/request";

const mapValidationErrors = (errors: Awaited<ReturnType<typeof validate>>) =>
  errors.flatMap((error) =>
    Object.values(error.constraints ?? {}).map((message) => ({
      field: error.property,
      message,
    })),
  );

const validateBrandDto =
  (
    dtoClass: typeof CreateBrandDto | typeof UpdateBrandDto | typeof ToggleBrandStatusDto,
    skipMissingProperties = false,
  ) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto = plainToInstance(dtoClass as never, req.body) as object;
      const errors = await validate(dto, { skipMissingProperties });
      if (errors.length > 0) {
        res.status(400).json({
          success: false,
          message: "Dữ liệu không hợp lệ",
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
      res.status(400).json({
        success: false,
        message: "Dữ liệu không hợp lệ",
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

export const validateCreateBrand = validateBrandDto(CreateBrandDto, false);
export const validateUpdateBrand = validateBrandDto(UpdateBrandDto, true);
export const validateToggleBrandStatus = validateBrandDto(
  ToggleBrandStatusDto,
  false,
);
