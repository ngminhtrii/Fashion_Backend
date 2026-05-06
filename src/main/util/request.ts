import { AppError } from '../exception/app-error';

export const readPathParam = (value: string | string[] | undefined, fieldName: string): string => {
  if (!value || Array.isArray(value)) {
    throw new AppError(`Invalid ${fieldName}`, 400);
  }
  return value;
};
