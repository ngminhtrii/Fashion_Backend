import { Type } from "class-transformer";
import {
  IsNotEmpty,
  IsNumber,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(200)
  name!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @Type(() => Number)
  @IsNumber()
  categoryId!: number;

  @Type(() => Number)
  @IsNumber()
  brandId!: number;
}

export class UpdateProductDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(200)
  name?: string;

  @IsString()
  @IsNotEmpty()
  description?: string;

  @Type(() => Number)
  @IsNumber()
  categoryId?: number;

  @Type(() => Number)
  @IsNumber()
  brandId?: number;
}
