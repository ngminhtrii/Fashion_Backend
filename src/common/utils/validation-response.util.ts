import { ValidationError } from "class-validator";
import { ErrorMessages } from "../constants/error-messages.vi";

const CONSTRAINT_PRIORITY = [
  "isNotEmpty",
  "isString",
  "minLength",
  "maxLength",
  "matches",
  "isBoolean",
  "isEnum",
  "arrayMinSize",
] as const;

/**
 * Chọn message lỗi validation
 * @param constraints - Các ràng buộc validation
 * @returns Message lỗi validation
 */
export const pickConstraintMessage = (
  constraints: Record<string, string>,
): string => {
  for (const key of CONSTRAINT_PRIORITY) {
    if (constraints[key]) {
      return constraints[key];
    }
  }
  const first = Object.values(constraints)[0];
  return first ?? ErrorMessages.VALIDATION;
};

/**
 * Ánh xạ các lỗi validation
 * @param errors - Các lỗi validation
 * @returns Các lỗi validation
 */
export const mapClassValidatorErrors = (errors: ValidationError[]) =>
  errors.map((error) => ({
    field: error.property,
    message: pickConstraintMessage(error.constraints ?? {}),
  }));

/**
 * Xây dựng body lỗi validation
 * @param errors - Các lỗi validation
 * @returns Body lỗi validation
 */
export const buildValidationErrorBody = (errors: ValidationError[]) => {
  const fieldErrors = mapClassValidatorErrors(errors);
  return {
    success: false as const,
    message: fieldErrors[0]?.message ?? ErrorMessages.VALIDATION,
    errors: fieldErrors,
  };
};
