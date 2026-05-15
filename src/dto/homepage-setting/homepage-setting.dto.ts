import { IsOptional, IsString, MaxLength } from "class-validator";

export class UpdateHomepageSettingDto {
  @IsOptional()
  @IsString()
  @MaxLength(200)
  heroTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  heroSubtitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8192)
  heroImageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  heroButtonText?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8192)
  heroButtonLink?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  sideTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  sideSubtitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(8192)
  sideImageUrl?: string;
}
