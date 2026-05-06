import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '../config/database';
import { successResponse, errorResponse, paginatedResponse, buildPagination } from '../common/utils/response';
import { getPaginationParams } from '../common/utils/pagination';
import { AuthRequest } from '../middleware/auth.middleware';

const CATEGORY_TYPES = ['CLOTHING', 'FOOTWEAR', 'HEADWEAR', 'BAG', 'BELT'] as const;
type CategoryType = typeof CATEGORY_TYPES[number];

export const getSizes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const type = req.query.type as CategoryType | undefined;

    const where = { deletedAt: null, ...(type && { type }) };

    const [sizes, total] = await Promise.all([
      prisma.size.findMany({ where, skip, take: limit, orderBy: [{ type: 'asc' }, { value: 'asc' }] }),
      prisma.size.count({ where }),
    ]);

    paginatedResponse(res, sizes, buildPagination(page, limit, total));
  } catch (err) { next(err); }
};

export const getDeletedSizes = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);

    const [sizes, total] = await Promise.all([
      prisma.size.findMany({ where: { deletedAt: { not: null } }, skip, take: limit, orderBy: { deletedAt: 'desc' } }),
      prisma.size.count({ where: { deletedAt: { not: null } } }),
    ]);

    paginatedResponse(res, sizes, buildPagination(page, limit, total));
  } catch (err) { next(err); }
};

export const getSizeById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const size = await prisma.size.findFirst({ where: { id: req.params.id, deletedAt: null } });
    if (!size) { errorResponse(res, 'Size not found', 404); return; }
    successResponse(res, size, 'Size retrieved');
  } catch (err) { next(err); }
};

export const getSizesByType = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const type = req.params.type as CategoryType;
    if (!CATEGORY_TYPES.includes(type as CategoryType)) {
      errorResponse(res, 'Invalid category type', 400);
      return;
    }

    const sizes = await prisma.size.findMany({
      where: { type, deletedAt: null },
      orderBy: { value: 'asc' },
    });

    successResponse(res, sizes, 'Sizes retrieved');
  } catch (err) { next(err); }
};

const sizeSchema = z.object({
  value: z.number().int().min(1),
  description: z.string().max(200).optional(),
  type: z.enum(CATEGORY_TYPES),
});

export const createSize = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = sizeSchema.parse(req.body);
    const size = await prisma.size.create({ data: { ...data, type: data.type as string } });
    successResponse(res, size, 'Size created', 201);
  } catch (err) { next(err); }
};

export const updateSize = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const data = sizeSchema.partial().parse(req.body);

    const existing = await prisma.size.findFirst({ where: { id, deletedAt: null } });
    if (!existing) { errorResponse(res, 'Size not found', 404); return; }

    const size = await prisma.size.update({ where: { id }, data: { ...data, ...(data.type && { type: data.type as string }) } });
    successResponse(res, size, 'Size updated');
  } catch (err) { next(err); }
};

export const deleteSize = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const existing = await prisma.size.findFirst({ where: { id, deletedAt: null } });
    if (!existing) { errorResponse(res, 'Size not found', 404); return; }

    await prisma.size.update({ where: { id }, data: { deletedAt: new Date(), deletedById: req.user!.id } });
    successResponse(res, null, 'Size deleted');
  } catch (err) { next(err); }
};

export const restoreSize = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const existing = await prisma.size.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!existing) { errorResponse(res, 'Size not found in trash', 404); return; }

    const size = await prisma.size.update({ where: { id }, data: { deletedAt: null, deletedById: null } });
    successResponse(res, size, 'Size restored');
  } catch (err) { next(err); }
};
