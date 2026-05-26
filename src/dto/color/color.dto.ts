import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateIf,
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

  @ValidateIf(
    (o: CreateColorDto) =>
      (o.type ?? ColorTypeDto.solid) === ColorTypeDto.solid,
  )
  @IsString()
  @IsNotEmpty()
  code?: string;

  @ValidateIf((o: CreateColorDto) => o.type === ColorTypeDto.half)
  @IsArray()
  @ArrayMinSize(2)
  @IsString({ each: true })
  colors?: string[];

  @IsOptional()
  @IsEnum(ColorTypeDto)
  type: ColorTypeDto = ColorTypeDto.solid;
}

export class UpdateColorDto {
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;

  @ValidateIf((o: UpdateColorDto) => o.type === ColorTypeDto.half)
  @IsArray()
  @ArrayMinSize(2)
  @IsString({ each: true })
  colors?: string[];

  @ValidateIf((o: UpdateColorDto) => o.type === ColorTypeDto.solid)
  @IsString()
  @IsNotEmpty()
  code?: string;

  @IsOptional()
  @IsEnum(ColorTypeDto)
  type?: ColorTypeDto;
}
