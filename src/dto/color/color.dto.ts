import { Type } from "class-transformer";
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export enum ColorTypeDto {
  solid = "solid",
  half = "half",
}

export class CreateColorDto {
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  colors!: string[];

  @IsOptional()
  @IsEnum(ColorTypeDto)
  type: ColorTypeDto = ColorTypeDto.solid;
}

export class UpdateColorDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  code?: string;

  @IsOptional()
  @Type(() => String)
  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  colors?: string[];

  @IsOptional()
  @IsEnum(ColorTypeDto)
  type?: ColorTypeDto;
}
