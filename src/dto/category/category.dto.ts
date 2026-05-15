import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreateCategoryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  type!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateCategoryDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  type?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  bannerTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bannerSubtitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  bannerImageUrl?: string;
}

export class ToggleCategoryStatusDto {
  @IsBoolean()
  isActive!: boolean;
}
