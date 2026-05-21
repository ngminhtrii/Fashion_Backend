import { cloudinary } from "../config/cloudinary";
import { generateUniqueSlug } from "../common/utils/slug";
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

type UploadFile =
  | (Express.Multer.File & { path: string; filename: string })
  | undefined;

export const brandService = {
  /**
   * Lấy danh sách thương hiệu
   * @param query Query
   * @param pagination Pagination
   * @returns Promise<{ data: BrandDto[]; total: number; message: string }>
   */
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

  /**
   * Lấy danh sách thương hiệu đã xóa
   * @param pagination Pagination
   * @returns Promise<{ data: BrandDto[]; total: number; message: string }>
   */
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

  /**
   * Lấy thương hiệu theo ID
   * @param id ID thương hiệu
   * @returns Promise<{ data: BrandDto; message: string }>
   */
  async getBrandById(id: string) {
    const brand = await brandRepository.findActiveById(id);
    if (!brand) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);
    return { data: toBrandDto(brand), message: SuccessVi.BRAND_RETRIEVED };
  },

  /**
   * Tạo thương hiệu
   * @param payload Payload
   * @param file File
   * @returns Promise<{ data: BrandDto; message: string; statusCode: number }>
   */
  async createBrand(payload: CreateBrandDto, file: UploadFile) {
    const { name, description } = payload;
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
      message: SuccessVi.BRAND_CREATED,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật thương hiệu
   * @param id ID thương hiệu
   * @param payload Payload
   * @param file File
   * @returns Promise<{ data: BrandDto; message: string }>
   */
  async updateBrand(id: string, payload: UpdateBrandDto, file: UploadFile) {
    const { name, description } = payload;
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);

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
    return { data: toBrandDto(brand), message: SuccessVi.BRAND_UPDATED };
  },

  /**
   * Xóa logo thương hiệu
   * @param id ID thương hiệu
   * @returns Promise<{ data: BrandDto; message: string }>
   */
  async removeBrandLogo(id: string) {
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);
    if (!existing.logoUrl && !existing.logoPublicId)
      throw new AppError(ErrorVi.BRAND_NO_LOGO, 400);

    if (existing.logoPublicId) {
      await cloudinary.uploader
        .destroy(existing.logoPublicId as string)
        .catch(() => undefined);
    }

    const brand = await brandRepository.update(id, {
      logoUrl: null,
      logoPublicId: null,
    });
    return { data: toBrandDto(brand), message: SuccessVi.BRAND_LOGO_REMOVED };
  },

  /**
   * Xóa thương hiệu
   * @param id ID thương hiệu
   * @param deletedById ID người xóa
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteBrand(id: string, deletedById: string) {
    const existing = await brandRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);
    await brandRepository.softDelete(id, deletedById);
    return { data: null, message: SuccessVi.BRAND_DELETED };
  },

  /**
   * Khôi phục thương hiệu
   * @param id ID thương hiệu
   * @returns Promise<{ data: BrandDto; message: string }>
   */
  async restoreBrand(id: string) {
    const existing = await brandRepository.findTrashedById(id);
    if (!existing) throw new AppError(ErrorVi.BRAND_NOT_FOUND_TRASH, 404);
    const brand = await brandRepository.restore(id);
    return { data: toBrandDto(brand), message: SuccessVi.BRAND_RESTORED };
  },

  /**
   * Bật/tắt trạng thái thương hiệu
   * @param id ID thương hiệu
   * @param payload Payload
   * @returns Promise<{ data: BrandDto; message: string }>
   */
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
