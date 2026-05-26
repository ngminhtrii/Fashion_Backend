import { IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";
import {
  FieldLabels,
  ValidationMessages as V,
} from "../../common/constants/validation-messages.vi";

/**
 * DTO để tạo sản phẩm mới
 */
export class CreateProductDto {
  @IsString({ message: V.string(FieldLabels.productName) })
  @IsNotEmpty({ message: V.required(FieldLabels.productName) })
  @MinLength(2, { message: V.minLength(FieldLabels.productName, 2) })
  @MaxLength(200, { message: V.maxLength(FieldLabels.productName, 200) })
  name!: string;

  @IsString({ message: V.string(FieldLabels.productDescription) })
  @IsNotEmpty({ message: V.required(FieldLabels.productDescription) })
  description!: string;

  @IsString({ message: V.string(FieldLabels.categoryId) })
  @IsNotEmpty({ message: V.required(FieldLabels.categoryId) })
  categoryId!: string;

  @IsString({ message: V.string(FieldLabels.brandId) })
  @IsNotEmpty({ message: V.required(FieldLabels.brandId) })
  brandId!: string;
}

/**
 * DTO để cập nhật sản phẩm
 */
export class UpdateProductDto {
  @IsString({ message: V.string(FieldLabels.productName) })
  @IsNotEmpty({ message: V.required(FieldLabels.productName) })
  @MinLength(2, { message: V.minLength(FieldLabels.productName, 2) })
  @MaxLength(200, { message: V.maxLength(FieldLabels.productName, 200) })
  name?: string;

  @IsString({ message: V.string(FieldLabels.productDescription) })
  @IsNotEmpty({ message: V.required(FieldLabels.productDescription) })
  description?: string;

  @IsString({ message: V.string(FieldLabels.categoryId) })
  @IsNotEmpty({ message: V.required(FieldLabels.categoryId) })
  categoryId?: string;

  @IsString({ message: V.string(FieldLabels.brandId) })
  @IsNotEmpty({ message: V.required(FieldLabels.brandId) })
  brandId?: string;
}
