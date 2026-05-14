import { IsBoolean, IsEnum, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export enum CategoryTypeDto {
  clothing = "clothing",
  footwear = "footwear",
  headwear = "headwear",
  bag = "bag",
  belt = "belt",
}

export class CreateCategoryDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsEnum(CategoryTypeDto)
  type!: CategoryTypeDto;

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
  @IsEnum(CategoryTypeDto)
  type?: CategoryTypeDto;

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
