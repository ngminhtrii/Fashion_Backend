import { NextFunction, Request, Response } from "express";
import { plainToInstance } from "class-transformer";
import { validate } from "class-validator";
import { UpdateHomepageSettingDto } from "../../dto/homepage-setting/homepage-setting.dto";

const mapValidationErrors = (errors: Awaited<ReturnType<typeof validate>>) =>
  errors.flatMap((error) =>
    Object.values(error.constraints ?? {}).map((message) => ({
      field: error.property,
      message,
    })),
  );

export const validateUpdateHomepageSetting = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const dto = plainToInstance(UpdateHomepageSettingDto, req.body);
    const errors = await validate(dto, { skipMissingProperties: true });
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
