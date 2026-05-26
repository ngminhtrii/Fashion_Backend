import {
  IsBoolean,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";
import { BRAND_NAME_PATTERN } from "../../common/constants/brand.constants";
import { ErrorMessages } from "../../common/constants/error-messages.vi";

export class CreateBrandDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  @Matches(BRAND_NAME_PATTERN, { message: ErrorMessages.BRAND_NAME_INVALID })
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateBrandDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class ToggleBrandStatusDto {
  @IsBoolean()
  isActive!: boolean;
}
