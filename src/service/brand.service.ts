import { z } from "zod";
import { cloudinary } from "../config/cloudinary";
import { generateUniqueSlug } from "../common/utils/slug";
import { AppError } from "../exceptions/app-error";
import { toBrandDto } from "../mapper/brand.mapper";
import { brandRepository } from "../repository/brand.repository";

type UploadFile =
  | (Express.Multer.File & { path: string; filename: string })
  | undefined;

const brandSchema = z.object({
  name: z.string().min(2).max(100),
  description: z.string().max(500).optional(),
});

export const brandService = {
  async getBrands(
    query: { isActive?: string },
    pagination: { skip: number; limit: number },
  ) {
    const isActive =
      query.isActive !== undefined ? query.isActive === "true" : undefined;
    const where = {
      deletedAt: null,
      ...(isActive !== undefined && { isActive }),
    };
    const [brands, total] = await brandRepository.listActive(
      where,
      pagination.skip,
      pagination.limit,
    );
    return { data: brands.map(toBrandDto), total };
  },

  async getDeletedBrands(pagination: { skip: number; limit: number }) {
    const [brands, total] = await brandRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return { data: brands.map(toBrandDto), total };
  },

  async getBrandById(id: string) {
    const brand = await brandRepository.findActiveById(id);
    if (!brand) throw new AppError("Brand not found", 404);
    return { data: toBrandDto(brand), message: "Brand retrieved" };
  },

  async createBrand(payload: unknown, file: UploadFile) {
    const { name, description } = brandSchema.parse(payload);
    const slug = await generateUniqueSlug(name, "brand");
    const brand = await brandRepository.create({
      name,
      slug,
      description,
      logoUrl: file?.path,
      logoPublicId: file?.filename,
    });
    return {
      data: toBrandDto(brand),
      message: "Brand created",
      statusCode: 201,
    };
  },

  async updateBrand(id: string, payload: unknown, file: UploadFile) {
    const { name, description } = brandSchema.partial().parse(payload);
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError("Brand not found", 404);

    let slug = existing.slug;
    if (name && name !== existing.name)
      slug = await generateUniqueSlug(name, "brand", id);

    let logoUrl = existing.logoUrl;
    let logoPublicId = existing.logoPublicId;

    if (file) {
      if (existing.logoPublicId)
        await cloudinary.uploader
          .destroy(existing.logoPublicId as string)
          .catch(() => undefined);
      logoUrl = file.path;
      logoPublicId = file.filename;
    }

    const brand = await brandRepository.update(id, {
      name,
      slug,
      description,
      logoUrl,
      logoPublicId,
    });
    return { data: toBrandDto(brand), message: "Brand updated" };
  },

  async removeBrandLogo(id: string) {
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError("Brand not found", 404);
    if (!existing.logoUrl && !existing.logoPublicId)
      throw new AppError("Brand has no logo", 400);

    if (existing.logoPublicId) {
      await cloudinary.uploader
        .destroy(existing.logoPublicId as string)
        .catch(() => undefined);
    }

    const brand = await brandRepository.update(id, {
      logoUrl: null,
      logoPublicId: null,
    });
    return { data: toBrandDto(brand), message: "Brand logo removed" };
  },

  async deleteBrand(id: string, deletedById: string) {
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError("Brand not found", 404);
    await brandRepository.softDelete(id, deletedById);
    return { data: null, message: "Brand deleted" };
  },

  async restoreBrand(id: string) {
    const existing = await brandRepository.findTrashedById(id);
    if (!existing) throw new AppError("Brand not found in trash", 404);
    const brand = await brandRepository.restore(id);
    return { data: toBrandDto(brand), message: "Brand restored" };
  },

  async toggleBrandStatus(id: string, payload: unknown) {
    const { isActive } = z.object({ isActive: z.boolean() }).parse(payload);
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError("Brand not found", 404);
    const brand = await brandRepository.update(id, { isActive });
    return {
      data: toBrandDto(brand),
      message: `Brand ${isActive ? "activated" : "deactivated"}`,
    };
  },
};
