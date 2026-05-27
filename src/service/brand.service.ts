import { SLUG_MODEL } from "../common/constants/slug.constants";
import { generateSlugFromName } from "../common/utils/slug";
import {
  deleteLocalUploadFile,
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
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";

export const brandService = {
  /**
   * Lấy danh sách thương hiệu
   * @param filters - Các bộ lọc
   * @param pagination - Thông tin phân trang
   * @returns Danh sách thương hiệu
   */
  async getBrands(
    filters: { isActive?: boolean },
    pagination: { skip: number; limit: number },
  ) {
    const [brands, total] = await brandRepository.listActive(
      filters,
      pagination.skip,
      pagination.limit,
    );
    return {
      data: brands.map(toBrandDto),
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Lấy danh sách thương hiệu đã xóa
   * @param pagination - Thông tin phân trang
   * @returns Danh sách thương hiệu đã xóa
   */
  async getDeletedBrands(pagination: { skip: number; limit: number }) {
    const [brands, total] = await brandRepository.listDeleted(
      pagination.skip,
      pagination.limit,
    );
    return {
      data: brands.map(toBrandDto),
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Lấy thương hiệu theo id
   * @param id - ID thương hiệu
   * @returns Thương hiệu đã lấy
   */
  async getBrandById(id: string) {
    const brand = await brandRepository.findActiveById(id);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }
    return {
      data: toBrandDto(brand!),
      message: SuccessMessages.BRAND_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Tạo thương hiệu mới
   * @param payload - Dữ liệu thương hiệu
   * @returns Thương hiệu đã tạo
   */
  async createBrand(payload: CreateBrandDto) {
    if (await brandRepository.findActiveByName(payload.name)) {
      throw new AppError(ErrorMessages.BRAND_NAME_DUPLICATED, 409);
    }

    if (await brandRepository.findTrashedByName(payload.name)) {
      throw new AppError(ErrorMessages.BRAND_NAME_DUPLICATED_IN_TRASH, 409);
    }

    const slug = await generateSlugFromName(payload.name, SLUG_MODEL.BRAND);
    const brand = await brandRepository.create({
      name: payload.name,
      slug,
      description: payload.description,
    });
    return {
      data: toBrandDto(brand!),
      message: SuccessMessages.BRAND_CREATED_SUCCESSFULLY,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật thương hiệu
   * @param id - ID thương hiệu
   * @param payload - Dữ liệu thương hiệu
   * @returns Thương hiệu đã cập nhật
   */
  async updateBrand(id: string, payload: UpdateBrandDto) {
    const brand = await brandRepository.findActiveById(id);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }

    if (await brandRepository.findActiveByName(payload.name)) {
      throw new AppError(ErrorMessages.BRAND_NAME_DUPLICATED, 409);
    }

    if (await brandRepository.findTrashedByName(payload.name)) {
      throw new AppError(ErrorMessages.BRAND_NAME_DUPLICATED_IN_TRASH, 409);
    }

    const updatedBrand = await brandRepository.update(id, {
      name: payload.name,
      slug: brand.slug,
      description: payload.description,
      logoUrl: brand.logoUrl,
      logoPublicId: brand.logoPublicId,
    });
    return {
      data: toBrandDto(updatedBrand!),
      message: SuccessMessages.BRAND_UPDATED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Tải lên logo thương hiệu
   * @param id - ID thương hiệu
   * @param file - File logo
   * @returns Thương hiệu đã tải lên logo
   */
  async uploadBrandLogo(brandId: string, logoFile?: Express.Multer.File) {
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
    const oldLogoPublicId = brand.logoPublicId;

    try {
      const updatedBrand = await brandRepository.update(brandId, {
        logoUrl: uploadedLogo.logoUrl,
        logoPublicId: uploadedLogo.logoPublicId,
      });
      await deleteLocalUploadFile(oldLogoPublicId);
      return {
        data: toBrandDto(updatedBrand!),
        message: SuccessMessages.BRAND_LOGO_UPLOADED_SUCCESSFULLY,
        statusCode: 200,
      };
    } catch (error) {
      await deleteLocalUploadFile(uploadedLogo.logoPublicId);
      throw error;
    }
  },

  /**
   * Xóa logo thương hiệu
   * @param id - ID thương hiệu
   * @returns Thương hiệu đã xóa logo
   */
  async removeBrandLogo(id: string) {
    const brand = await brandRepository.findActiveById(id);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }
    if (!brand.logoUrl && !brand.logoPublicId) {
      throw new AppError(ErrorMessages.BRAND_NO_LOGO, 400);
    }

    await deleteLocalUploadFile(brand.logoPublicId);

    const updatedBrand = await brandRepository.update(id, {
      logoUrl: null,
      logoPublicId: null,
    });
    return {
      data: toBrandDto(updatedBrand!),
      message: SuccessMessages.BRAND_LOGO_REMOVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Xóa thương hiệu
   * @param id - ID thương hiệu
   * @param deletedById - ID người xóa
   * @returns Thương hiệu đã xóa
   */
  async deleteBrand(id: string, deletedById: string) {
    const brand = await brandRepository.findActiveById(id);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }

    await brandRepository.softDelete(id, deletedById);
    return {
      data: null,
      message: SuccessMessages.BRAND_DELETED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Khôi phục thương hiệu
   * @param id - ID thương hiệu
   * @returns Thương hiệu đã khôi phục
   */
  async restoreBrand(id: string) {
    const brand = await brandRepository.findTrashedById(id);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND_IN_TRASH, 404);
    }
    const restoredBrand = await brandRepository.restore(id);
    return {
      data: toBrandDto(restoredBrand!),
      message: SuccessMessages.BRAND_RESTORED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Kích hoạt/vô hiệu hóa thương hiệu
   * @param id - ID thương hiệu
   * @param payload - Dữ liệu kích hoạt/vô hiệu hóa thương hiệu
   * @returns Thương hiệu đã kích hoạt/vô hiệu hóa
   */
  async toggleBrandStatus(id: string, payload: ToggleBrandStatusDto) {
    if (!(await brandRepository.findActiveById(id))) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }
    const updatedBrand = await brandRepository.update(id, {
      isActive: payload.isActive,
    });
    return {
      data: toBrandDto(updatedBrand!),
      message: payload.isActive
        ? SuccessMessages.BRAND_ACTIVATED_SUCCESSFULLY
        : SuccessMessages.BRAND_DEACTIVATED_SUCCESSFULLY,
      statusCode: 200,
    };
  },
};
