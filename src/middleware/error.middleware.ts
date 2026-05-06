import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../exceptions/app-error';

interface PrismaError extends Error {
  code?: string;
  meta?: { target?: string[] };
}

export const errorMiddleware = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('[Error]', err);

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: err.errors.map((e) => ({ field: e.path.join('.'), message: e.message })),
    });
    return;
  }

  const prismaErr = err as PrismaError;
  if (prismaErr.code === 'P2002') {
    const fields = prismaErr.meta?.target || [];
    res.status(409).json({
      success: false,
      message: `${fields.join(', ')} already exists`,
      errors: [],
    });
    return;
  }

  if (prismaErr.code === 'P2025') {
    res.status(404).json({
      success: false,
      message: 'Record not found',
      errors: [],
    });
    return;
  }

  if (err.name === 'PrismaClientValidationError') {
    res.status(400).json({
      success: false,
      message: 'Invalid data provided',
      errors: [],
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ success: false, message: err.message, errors: [] });
    return;
  }

  const statusCode = (err as { statusCode?: number }).statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
    errors: [],
  });
};

export const notFoundMiddleware = (_req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    errors: [],
  });
};
