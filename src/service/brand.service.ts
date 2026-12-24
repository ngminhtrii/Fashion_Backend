import { SLUG_MODEL } from "../common/constants/slug.constants";
import { generateSlugFromName } from "../common/utils/slug";
import {
  deleteStoredUpload,
  finalizeBrandLogoUpload,
} from "../common/utils/cloudinary-storage";
import { resolveBrandLogoBasename } from "../common/utils/file-storage";
import { AppError } from "../exceptions/app-error";
import { toCreateBrandParam } from "../dto/brand/param/create-brand.param";
import { toUpdateBrandParam } from "../dto/brand/param/update-brand.param";
import type { CreateBrandRequest } from "../dto/brand/request/create-brand.request";
import type { ToggleBrandStatusRequest } from "../dto/brand/request/toggle-brand-status.request";
import type { UpdateBrandRequest } from "../dto/brand/request/update-brand.request";
import {
  toBrandResponse,
  type BrandListSuccessResponse,
  type BrandSuccessResponse,
} from "../dto/brand/response/brand.response";
import { brandRepository } from "../repository/brand.repository";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";

export const brandService = {
  async getBrands(
    filters: { isActive?: boolean },
    pagination: { skip: number; limit: number },
  ): Promise<BrandListSuccessResponse> {
    const [brands, total] = await brandRepository.listActive(
      filters,
      pagination.skip,
      pagination.limit,
    );
    return {
      data: brands.map(toBrandResponse),
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async getDeletedBrands(pagination: {
    skip: number;
    limit: number;
  }): Promise<BrandListSuccessResponse> {
    const [brands, total] = await brandRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return {
      data: brands.map(toBrandResponse),
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async getBrandById(brandId: string): Promise<BrandSuccessResponse> {
    const brand = await brandRepository.findActiveById(brandId);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }
    return {
      data: toBrandResponse(brand),
      message: SuccessMessages.BRAND_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async createBrand(payload: CreateBrandRequest): Promise<BrandSuccessResponse> {
    if (await brandRepository.findActiveByName(payload.name)) {
      throw new AppError(ErrorMessages.BRAND_NAME_DUPLICATED, 409);
    }

    if (await brandRepository.findTrashedByName(payload.name)) {
      throw new AppError(ErrorMessages.BRAND_NAME_DUPLICATED_IN_TRASH, 409);
    }

    const slug = await generateSlugFromName(payload.name, SLUG_MODEL.BRAND);
    const createdBrand = await brandRepository.createBrand(
      toCreateBrandParam({
        name: payload.name,
        slug,
        description: payload.description ?? null,
      }),
    );

    if (!createdBrand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 500);
    }

    return {
      data: toBrandResponse(createdBrand),
      message: SuccessMessages.BRAND_CREATED_SUCCESSFULLY,
      statusCode: 201,
    };
  },

  async updateBrand(
    brandId: string,
    payload: UpdateBrandRequest,
  ): Promise<BrandSuccessResponse> {
    const brand = await brandRepository.findActiveById(brandId);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }

    if (await brandRepository.findActiveByName(payload.name)) {
      throw new AppError(ErrorMessages.BRAND_NAME_DUPLICATED, 409);
    }

    if (await brandRepository.findTrashedByName(payload.name)) {
      throw new AppError(ErrorMessages.BRAND_NAME_DUPLICATED_IN_TRASH, 409);
    }

    const updatedBrand = await brandRepository.update(
      toUpdateBrandParam(brandId, {
        name: payload.name,
        slug: brand.slug,
        description: payload.description ?? null,
        logoUrl: brand.logo_url,
        logoPublicId: brand.logo_public_id,
      }),
    );
    if (!updatedBrand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 500);
    }
    return {
      data: toBrandResponse(updatedBrand),
      message: SuccessMessages.BRAND_UPDATED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async uploadBrandLogo(
    brandId: string,
    logoFile?: Express.Multer.File,
  ): Promise<BrandSuccessResponse> {
    if (!logoFile) {
      throw new AppError(ErrorMessages.NO_FILE_UPLOADED, 400);
    }

    const brand = await brandRepository.findActiveById(brandId);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }

    const logoBasename = resolveBrandLogoBasename({
      name: brand.name,
      slug: brand.slug,
      brandId,
      originalname: logoFile.originalname,
    });
    const uploadedLogo = await finalizeBrandLogoUpload(logoFile, logoBasename);
    const oldLogoPublicId = brand.logo_public_id;

    const updatedBrand = await brandRepository.update(
      toUpdateBrandParam(brandId, {
        logoUrl: uploadedLogo.logoUrl,
        logoPublicId: uploadedLogo.logoPublicId,
      }),
    ).catch(async (error) => {
      try {
        await deleteStoredUpload(uploadedLogo.logoPublicId);
      } catch (cleanupError) {
        console.error(
          "Could not remove the new brand logo after update failure:",
          cleanupError,
        );
      }
      throw error;
    });
    if (!updatedBrand) {
      await deleteStoredUpload(uploadedLogo.logoPublicId);
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 500);
    }

    if (oldLogoPublicId) {
      try {
        await deleteStoredUpload(oldLogoPublicId);
      } catch (error) {
        console.error("Could not remove the replaced brand logo:", error);
      }
    }

    return {
      data: toBrandResponse(updatedBrand),
      message: SuccessMessages.BRAND_LOGO_UPLOADED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async removeBrandLogo(brandId: string): Promise<BrandSuccessResponse> {
    const brand = await brandRepository.findActiveById(brandId);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }
    if (!brand.logo_url && !brand.logo_public_id) {
      throw new AppError(ErrorMessages.BRAND_NO_LOGO, 400);
    }

    const updatedBrand = await brandRepository.update(
      toUpdateBrandParam(brandId, {
        logoUrl: null,
        logoPublicId: null,
      }),
    );
    if (!updatedBrand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 500);
    }
    try {
      await deleteStoredUpload(brand.logo_public_id);
    } catch (error) {
      console.error("Could not remove the brand logo:", error);
    }
    return {
      data: toBrandResponse(updatedBrand),
      message: SuccessMessages.BRAND_LOGO_REMOVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async deleteBrand(brandId: string, deletedById: string) {
    const brand = await brandRepository.findActiveById(brandId);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }

    await brandRepository.softDelete(brandId, deletedById);
    return {
      data: null,
      message: SuccessMessages.BRAND_DELETED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async restoreBrand(brandId: string): Promise<BrandSuccessResponse> {
    const brand = await brandRepository.findTrashedById(brandId);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND_IN_TRASH, 404);
    }
    const restoredBrand = await brandRepository.restore(brandId);
    if (!restoredBrand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND_IN_TRASH, 500);
    }
    return {
      data: toBrandResponse(restoredBrand),
      message: SuccessMessages.BRAND_RESTORED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  async toggleBrandStatus(
    brandId: string,
    payload: ToggleBrandStatusRequest,
  ): Promise<BrandSuccessResponse> {
    if (!(await brandRepository.findActiveById(brandId))) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }
    const updatedBrand = await brandRepository.update(
      toUpdateBrandParam(brandId, { isActive: payload.isActive }),
    );
    if (!updatedBrand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 500);
    }
    return {
      data: toBrandResponse(updatedBrand),
      message: payload.isActive
        ? SuccessMessages.BRAND_ACTIVATED_SUCCESSFULLY
        : SuccessMessages.BRAND_DEACTIVATED_SUCCESSFULLY,
      statusCode: 200,
    };
  },
};
