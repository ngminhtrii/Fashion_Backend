import { z } from 'zod';
import prisma from '../config/database';
import { cloudinary } from '../config/cloudinary';
import { generateUniqueSlug } from '../util/slug';
import { AppError } from '../exception/app-error';
import { toBrandDto } from '../mapper/brand.mapper';

type UploadFile = (Express.Multer.File & { path: string; filename: string }) | undefined;

const brandSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
});

export const brandService = {
  async getBrands(query: { isActive?: string }, pagination: { skip: number; limit: number }) {
    const isActive = query.isActive !== undefined ? query.isActive === 'true' : undefined;
    const where = { deletedAt: null, ...(isActive !== undefined && { isActive }) };
    const [brands, total] = await Promise.all([
      prisma.brand.findMany({ where, skip: pagination.skip, take: pagination.limit, orderBy: { name: 'asc' } }),
      prisma.brand.count({ where }),
    ]);
    return { data: brands.map(toBrandDto), total };
  },

  async getDeletedBrands(pagination: { skip: number; limit: number }) {
    const where = { deletedAt: { not: null } };
    const [brands, total] = await Promise.all([
      prisma.brand.findMany({ where, skip: pagination.skip, take: pagination.limit, orderBy: { deletedAt: 'desc' } }),
      prisma.brand.count({ where }),
    ]);
    return { data: brands.map(toBrandDto), total };
  },

  async getBrandById(id: string) {
    const brand = await prisma.brand.findFirst({ where: { id, deletedAt: null } });
    if (!brand) throw new AppError('Brand not found', 404);
    return { data: toBrandDto(brand), message: 'Brand retrieved' };
  },

  async createBrand(payload: unknown, file: UploadFile) {
    const { name, description } = brandSchema.parse(payload);
    const slug = await generateUniqueSlug(name, 'brand');
    const brand = await prisma.brand.create({
      data: { name, slug, description, logoUrl: file?.path, logoPublicId: file?.filename },
    });
    return { data: toBrandDto(brand), message: 'Brand created', statusCode: 201 };
  },

  async updateBrand(id: string, payload: unknown, file: UploadFile) {
    const { name, description } = brandSchema.partial().parse(payload);
    const existing = await prisma.brand.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Brand not found', 404);

    let slug = existing.slug;
    if (name && name !== existing.name) slug = await generateUniqueSlug(name, 'brand', id);

    let logoUrl = existing.logoUrl;
    let logoPublicId = existing.logoPublicId;

    if (file) {
      if (existing.logoPublicId) await cloudinary.uploader.destroy(existing.logoPublicId as string).catch(() => undefined);
      logoUrl = file.path;
      logoPublicId = file.filename;
    }

    const brand = await prisma.brand.update({
      where: { id },
      data: { name, slug, description, logoUrl, logoPublicId },
    });
    return { data: toBrandDto(brand), message: 'Brand updated' };
  },

  async deleteBrand(id: string, deletedById: string) {
    const existing = await prisma.brand.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Brand not found', 404);
    await prisma.brand.update({ where: { id }, data: { deletedAt: new Date(), deletedById } });
    return { data: null, message: 'Brand deleted' };
  },

  async restoreBrand(id: string) {
    const existing = await prisma.brand.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!existing) throw new AppError('Brand not found in trash', 404);
    const brand = await prisma.brand.update({ where: { id }, data: { deletedAt: null, deletedById: null } });
    return { data: toBrandDto(brand), message: 'Brand restored' };
  },

  async toggleBrandStatus(id: string, payload: unknown) {
    const { isActive } = z.object({ isActive: z.boolean() }).parse(payload);
    const existing = await prisma.brand.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Brand not found', 404);
    const brand = await prisma.brand.update({ where: { id }, data: { isActive } });
    return { data: toBrandDto(brand), message: `Brand ${isActive ? 'activated' : 'deactivated'}` };
  },
};
