import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import {
  FieldLabels,
  ValidationMessages as V,
} from "../../common/constants/validation-messages.vi";

export class CreateCategoryDto {
  @IsString({ message: V.string(FieldLabels.categoryName) })
  @MinLength(2, { message: V.minLength(FieldLabels.categoryName, 2) })
  @MaxLength(100, { message: V.maxLength(FieldLabels.categoryName, 100) })
  name!: string;

  @IsString({ message: V.string(FieldLabels.categoryType) })
  @MinLength(1, { message: V.minLength(FieldLabels.categoryType, 1) })
  @MaxLength(50, { message: V.maxLength(FieldLabels.categoryType, 50) })
  type!: string;

  @IsOptional()
  @IsString({ message: V.string(FieldLabels.categoryDescription) })
  @MaxLength(500, {
    message: V.maxLength(FieldLabels.categoryDescription, 500),
  })
  description?: string;
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsString({ message: V.string(FieldLabels.categoryName) })
  @MinLength(2, { message: V.minLength(FieldLabels.categoryName, 2) })
  @MaxLength(100, { message: V.maxLength(FieldLabels.categoryName, 100) })
  name?: string;

  @IsOptional()
  @IsString({ message: V.string(FieldLabels.categoryType) })
  @MinLength(1, { message: V.minLength(FieldLabels.categoryType, 1) })
  @MaxLength(50, { message: V.maxLength(FieldLabels.categoryType, 50) })
  type?: string;

  @IsOptional()
  @IsString({ message: V.string(FieldLabels.categoryDescription) })
  @MaxLength(500, {
    message: V.maxLength(FieldLabels.categoryDescription, 500),
  })
  description?: string;

  @IsOptional()
  @IsString({ message: V.string(FieldLabels.categoryBannerTitle) })
  @MaxLength(200, {
    message: V.maxLength(FieldLabels.categoryBannerTitle, 200),
  })
  bannerTitle?: string;

  @IsOptional()
  @IsString({ message: V.string(FieldLabels.categoryBannerSubtitle) })
  @MaxLength(500, {
    message: V.maxLength(FieldLabels.categoryBannerSubtitle, 500),
  })
  bannerSubtitle?: string;

  @IsOptional()
  @IsString({ message: V.string(FieldLabels.categoryBannerImageUrl) })
  @MaxLength(2000, {
    message: V.maxLength(FieldLabels.categoryBannerImageUrl, 2000),
  })
  bannerImageUrl?: string;
}

export class ToggleCategoryStatusDto {
  @IsBoolean({ message: V.boolean(FieldLabels.isActive) })
  isActive!: boolean;
}
