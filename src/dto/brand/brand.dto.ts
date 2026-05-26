import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { BRAND_NAME_PATTERN } from "../../common/constants/brand.constants";
import {
  FieldLabels,
  ValidationMessages as V,
} from "../../common/constants/validation-messages.vi";

export class CreateBrandDto {
  @IsNotEmpty({ message: V.required(FieldLabels.brandName) })
  @IsString({ message: V.string(FieldLabels.brandName) })
  @MinLength(2, { message: V.minLength(FieldLabels.brandName, 2) })
  @MaxLength(100, { message: V.maxLength(FieldLabels.brandName, 100) })
  @Matches(BRAND_NAME_PATTERN, {
    message: V.matches(FieldLabels.brandName, "chỉ được gồm chữ và số"),
  })
  name!: string;

  @IsOptional()
  @IsString({ message: V.string(FieldLabels.brandDescription) })
  @MaxLength(500, {
    message: V.maxLength(FieldLabels.brandDescription, 500),
  })
  description?: string;
}

export class UpdateBrandDto {
  @IsNotEmpty({ message: V.required(FieldLabels.brandName) })
  @IsString({ message: V.string(FieldLabels.brandName) })
  @MinLength(2, { message: V.minLength(FieldLabels.brandName, 2) })
  @MaxLength(100, { message: V.maxLength(FieldLabels.brandName, 100) })
  @Matches(BRAND_NAME_PATTERN, {
    message: V.matches(FieldLabels.brandName, "chỉ được gồm chữ và số"),
  })
  name!: string;

  @IsOptional()
  @IsString({ message: V.string(FieldLabels.brandDescription) })
  @MaxLength(500, {
    message: V.maxLength(FieldLabels.brandDescription, 500),
  })
  description?: string;
}

export class ToggleBrandStatusDto {
  @IsBoolean({ message: V.boolean(FieldLabels.isActive) })
  isActive!: boolean;
}
