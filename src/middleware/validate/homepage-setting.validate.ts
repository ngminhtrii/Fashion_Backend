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
    const raw = { ...(req.body as Record<string, unknown>) };
    const dto = plainToInstance(UpdateHomepageSettingDto, raw);
    const errors = await validate(dto, { skipMissingProperties: true });
    if (errors.length > 0) {
      res.status(400).json({
        success: false,
        message: "Dữ liệu không hợp lệ",
        errors: mapValidationErrors(errors),
      });
      return;
    }
    // Giữ body gốc (camelCase từ client). Gán `req.body = dto` có thể làm mất field
    // (vd. sideImageUrl) tùy phiên bản class-transformer / optional properties.
    req.body = raw as typeof req.body;
    next();
  } catch (err) {
    next(err);
  }
};
