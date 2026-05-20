import { NextFunction, Request, Response } from "express";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { CreateColorDto, UpdateColorDto } from "../../dto/color/color.dto";

const validateColorDto =
  (
    dtoClass: typeof CreateColorDto | typeof UpdateColorDto,
    skipMissingProperties = false,
  ) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const dto = plainToInstance(dtoClass, req.body);
      const errors = await validate(dto, { skipMissingProperties });

      if (errors.length > 0) {
        res.status(400).json({
          success: false,
          message: "Dữ liệu không hợp lệ",
          errors: errors.flatMap((error) =>
            Object.values(error.constraints ?? {}).map((message) => ({
              field: error.property,
              message,
            })),
          ),
        });
        return;
      }

      req.body = dto;
      next();
    } catch (err) {
      next(err);
    }
  };

export const validateCreateColor = validateColorDto(CreateColorDto, false);
export const validateUpdateColor = validateColorDto(UpdateColorDto, true);
