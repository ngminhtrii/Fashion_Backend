import { SLUG_MODEL } from "../common/constants/slug.constants";
import { generateSlugFromName } from "../common/utils/slug";
import {
  deleteLocalUploadFile,
  deleteUploadedBrandLogoFile,
  finalizeBrandLogoUpload,
  resolveBrandLogoBasename,
} from "../common/utils/file-storage";
import { AppError } from "../exceptions/app-error";
import {
  CreateBrandDto,
  ToggleBrandStatusDto,
  UpdateBrandDto,
} from "../dto/brand/brand.dto";
import { toBrandDto } from "../mapper/brand.mapper";
import { brandRepository } from "../repository/brand.repository";
import { ErrorVi } from "../common/constants/error-messages.vi";
import { SuccessVi } from "../common/constants/success-messages.vi";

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
    return {
      data: brands.map(toBrandDto),
      total,
      message: SuccessVi.LIST_RETRIEVED,
    };
  },

  async getDeletedBrands(pagination: { skip: number; limit: number }) {
    const [brands, total] = await brandRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return {
      data: brands.map(toBrandDto),
      total,
      message: SuccessVi.LIST_RETRIEVED,
    };
  },

  async getBrandById(id: string) {
    const brand = await brandRepository.findActiveById(id);
    if (!brand) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);
    return { data: toBrandDto(brand), message: SuccessVi.BRAND_RETRIEVED };
  },

  async createBrand(payload: CreateBrandDto) {
    if (await brandRepository.findActiveByName(payload.name))
      throw new AppError(ErrorVi.BRAND_NAME_EXISTS, 409);

    const slug = await generateSlugFromName(payload.name, SLUG_MODEL.BRAND);
    const brand = await brandRepository.create({
      name: payload.name,
      slug,
      description: payload.description,
    });
    return {
      data: toBrandDto(brand),
      message: SuccessVi.BRAND_CREATED,
      statusCode: 201,
    };
  },

  async updateBrand(id: string, payload: UpdateBrandDto) {
    const { name, description } = payload;
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);

    const brand = await brandRepository.update(id, {
      name,
      slug: existing.slug,
      description,
      logoUrl: existing.logoUrl,
      logoPublicId: existing.logoPublicId,
    });
    return { data: toBrandDto(brand), message: SuccessVi.BRAND_UPDATED };
  },

  async uploadBrandLogo(id: string, file?: Express.Multer.File) {
    if (!file) throw new AppError(ErrorVi.NO_FILE_UPLOADED, 400);

    const existing = await brandRepository.findActiveById(id);
    if (!existing) {
      await deleteUploadedBrandLogoFile(file);
      throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);
    }

    const basename = resolveBrandLogoBasename({
      name: existing.name,
      slug: existing.slug,
      brandId: id,
      originalname: file.originalname,
    });
    const newLogo = await finalizeBrandLogoUpload(file, basename);
    const previousLogoPublicId = existing.logoPublicId;

    try {
      const brand = await brandRepository.update(id, {
        logoUrl: newLogo.logoUrl,
        logoPublicId: newLogo.logoPublicId,
      });
      await deleteLocalUploadFile(previousLogoPublicId);
      return {
        data: toBrandDto(brand),
        message: SuccessVi.BRAND_LOGO_UPLOADED,
      };
    } catch (err) {
      await deleteLocalUploadFile(newLogo.logoPublicId);
      throw err;
    }
  },

  async removeBrandLogo(id: string) {
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);
    if (!existing.logoUrl && !existing.logoPublicId)
      throw new AppError(ErrorVi.BRAND_NO_LOGO, 400);

    await deleteLocalUploadFile(existing.logoPublicId);

    const brand = await brandRepository.update(id, {
      logoUrl: null,
      logoPublicId: null,
    });
    return { data: toBrandDto(brand), message: SuccessVi.BRAND_LOGO_REMOVED };
  },

  async deleteBrand(id: string, deletedById: string) {
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);
    await deleteLocalUploadFile(existing.logoPublicId);
    await brandRepository.softDelete(id, deletedById);
    return { data: null, message: SuccessVi.BRAND_DELETED };
  },

  async restoreBrand(id: string) {
    const existing = await brandRepository.findTrashedById(id);
    if (!existing) throw new AppError(ErrorVi.BRAND_NOT_FOUND_TRASH, 404);
    const brand = await brandRepository.restore(id);
    return { data: toBrandDto(brand), message: SuccessVi.BRAND_RESTORED };
  },

  async toggleBrandStatus(id: string, payload: ToggleBrandStatusDto) {
    const { isActive } = payload;
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);
    const brand = await brandRepository.update(id, { isActive });
    return {
      data: toBrandDto(brand),
      message: isActive
        ? SuccessVi.BRAND_ACTIVATED
        : SuccessVi.BRAND_DEACTIVATED,
    };
  },
};
