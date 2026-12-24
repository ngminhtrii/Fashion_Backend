import path from "path";
import {
  deleteStoredUpload,
  finalizeStoredUploads,
} from "../../common/utils/cloudinary-storage";
import {
  slugifyFilenameBase,
  UPLOAD_FOLDERS,
} from "../../common/utils/file-storage";
import { SLUG_MODEL } from "../../common/constants/slug.constants";
import { generateSlugFromName } from "../../common/utils/slug";
import { AppError } from "../../exceptions/app-error";
import {
  CreateProductDto,
  UpdateProductDto,
} from "../../dto/product/product.dto";
import {
  productImageMapper,
  UploadedProductFile,
} from "../../mapper/product-image.mapper";
import { productImageService } from "./product-image.service";
import { productListService } from "./product-list.service";
import { productMapper } from "../../mapper/product.mapper";
import { productRepository } from "../../repository/product.repository";
import { productStockService } from "./product-stock.service";
import { ProductPagination } from "../../types/product.types";
import { ErrorMessages } from "../../common/constants/error-messages.vi";
import { SuccessMessages } from "../../common/constants/success-messages.vi";
import { categoryRepository } from "../../repository/category.repository";
import { brandRepository } from "../../repository/brand.repository";

export const productService = {
  /**
   * Lấy danh sách sản phẩm
   * @param query Thông tin query
   * @param pagination Thông tin pagination
   * @returns Danh sách sản phẩm
   */
  getProducts: productListService.getProducts,
  /**
   * Lấy danh sách sản phẩm đã xóa
   * @param pagination Thông tin pagination
   * @returns Danh sách sản phẩm đã xóa
   */
  getDeletedProducts: productListService.getDeletedProducts,

  /**
   * Lấy sản phẩm theo ID
   * @param id ID sản phẩm
   * @returns Sản phẩm
   */
  async getProductById(id: string) {
    const product = await productRepository.findById(id);
    if (!product) {
      throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);
    }

    return {
      data: productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
      message: SuccessMessages.PRODUCT_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Lấy sản phẩm theo slug
   * @param slug Slug sản phẩm
   * @returns Sản phẩm
   */
  async getProductBySlug(slug: string) {
    const product = await productRepository.findBySlug(slug);
    if (!product || !product.isActive) {
      throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);
    }

    const publicVariants = product.variants.filter(
      (variant) => variant.isActive && !variant.deletedAt,
    );
    if (!publicVariants.length) {
      throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);
    }

    return {
      data: productMapper.withSummary(
        { ...product, variants: publicVariants },
        productStockService.computeVariantSummary(publicVariants),
      ),
      message: SuccessMessages.PRODUCT_RETRIEVED_SUCCESSFULLY,
      statusCode: 200,
    };
  },

  /**
   * Tạo sản phẩm
   * @param data Thông tin sản phẩm
   * @param files Các file được tải lên
   * @returns Sản phẩm
   */
  async createProduct(data: CreateProductDto, files?: Express.Multer.File[]) {
    const category = await categoryRepository.findActiveById(data.categoryId);
    if (!category) {
      throw new AppError(ErrorMessages.CATEGORY_NOT_FOUND, 404);
    }

    const brand = await brandRepository.findActiveById(data.brandId);
    if (!brand) {
      throw new AppError(ErrorMessages.BRAND_NOT_FOUND, 404);
    }

    const slug = await generateSlugFromName(data.name, SLUG_MODEL.PRODUCT);

    let finalizedFiles: UploadedProductFile[] | undefined;
    if (files?.length) {
      finalizedFiles = await finalizeStoredUploads(
        files,
        UPLOAD_FOLDERS.products,
        (index, file) => {
          const base = slugifyFilenameBase(
            path.parse(file.originalname).name,
            "product-image",
          );
          return `${slug}-${base}-${index + 1}`;
        },
      );
    }

    try {
      const product = await productRepository.create({
        name: data.name,
        description: data.description,
        categoryId: category.id,
        brandId: brand.brand_id,
        slug,
        images: productImageMapper.mapCreateImages(finalizedFiles),
      });

      return {
        data: product,
        message: SuccessMessages.PRODUCT_CREATED,
        statusCode: 201,
      };
    } catch (err) {
      if (finalizedFiles?.length) {
        await Promise.all(
          finalizedFiles.map((f) => deleteStoredUpload(f.filename)),
        );
      }
      throw err;
    }
  },

  /**
   * Cập nhật sản phẩm
   * @param id ID sản phẩm
   * @param payload Thông tin cập nhật
   * @returns Sản phẩm
   */
  async updateProduct(id: string, payload: UpdateProductDto) {
    const existing = await productRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);

    const updateData: Record<string, unknown> = {
      ...(payload.name !== undefined && { name: payload.name }),
      ...(payload.description !== undefined && {
        description: payload.description,
      }),
      ...(payload.categoryId !== undefined && {
        categoryId: String(payload.categoryId),
      }),
      ...(payload.brandId !== undefined && {
        brandId: String(payload.brandId),
      }),
      slug: existing.slug,
    };

    const product = await productRepository.updateById(id, updateData);

    return {
      data: product,
      message: SuccessMessages.PRODUCT_UPDATED,
    };
  },

  /**
   * Xóa sản phẩm
   * @param id ID sản phẩm
   * @param deletedById ID người xóa
   * @returns Sản phẩm
   */
  async deleteProduct(id: string, deletedById: string) {
    const product = await productRepository.findActiveById(id);
    if (!product) {
      throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);
    }

    await productRepository.softDelete(id, deletedById);
    return {
      data: null,
      message: SuccessMessages.PRODUCT_DELETED,
      statusCode: 200,
    };
  },

  /**
   * Khôi phục sản phẩm
   * @param id ID sản phẩm
   * @returns Sản phẩm
   */
  async restoreProduct(id: string) {
    const product = await productRepository.findDeletedById(id);
    if (!product)
      throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND_TRASH, 404);

    const restoredProduct = await productRepository.restore(id);
    return {
      data: restoredProduct,
      message: SuccessMessages.PRODUCT_RESTORED,
      statusCode: 200,
    };
  },

  /**
   * Chuyển đổi trạng thái sản phẩm
   * @param id ID sản phẩm
   * @param isActive Trạng thái sản phẩm
   * @returns Sản phẩm
   */
  async toggleProductStatus(id: string, isActive: boolean) {
    const product = await productRepository.findActiveById(id);
    if (!product) {
      throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);
    }

    const updatedProduct = await productRepository.updateStatus(id, isActive);
    return {
      data: updatedProduct,
      message: isActive
        ? SuccessMessages.PRODUCT_ACTIVATED
        : SuccessMessages.PRODUCT_DEACTIVATED,
      statusCode: 200,
    };
  },

  /**
   * Lấy tổng số lượng sản phẩm
   * @param id ID sản phẩm
   * @returns Tổng số lượng sản phẩm
   */
  async getProductStockSummary(id: string) {
    const product = await productRepository.findByIdForStockSummary(id);
    if (!product) {
      throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);
    }

    return {
      data: productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
      message: SuccessMessages.PRODUCT_STOCK_REFRESHED,
      statusCode: 200,
    };
  },

  /**
   * Làm mới trạng thái tồn kho sản phẩm
   * @param id ID sản phẩm
   * @returns Tổng số lượng sản phẩm
   */
  async refreshProductStockStatus(id: string) {
    return this.getProductStockSummary(id);
  },

  /**
   * Lấy đánh giá sản phẩm
   * @param id ID sản phẩm
   * @param query Thông tin query
   * @param pagination Thông tin pagination
   * @returns Danh sách đánh giá
   */
  async getProductReviews(
    id: string,
    query: { rating?: string },
    pagination: ProductPagination,
  ) {
    const rating = query.rating ? parseInt(query.rating, 10) : undefined;
    const where = {
      productId: id,
      deletedAt: null,
      isActive: true,
      ...(rating && { rating }),
    };

    const [reviews, total] = await productRepository.findReviews(
      where,
      pagination,
    );
    return {
      data: reviews,
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
    };
  },

  /**
   * Xóa ảnh sản phẩm
   * @param id ID sản phẩm
   * @param imageId ID ảnh sản phẩm
   * @returns Sản phẩm
   */
  async deleteProductImage(id: string, imageId: string) {
    const image = await productRepository.findImageById(id, imageId);
    if (!image) throw new AppError(ErrorMessages.IMAGE_NOT_FOUND, 404);

    await productImageService.deleteProductImage(id, imageId);
    return { data: null, message: SuccessMessages.PRODUCT_IMAGE_DELETED };
  },

  /**
   * Tải lên ảnh sản phẩm
   * @param id ID sản phẩm
   * @param files Các file được tải lên
   * @returns Sản phẩm
   */
  async uploadProductImages(id: string, files?: Express.Multer.File[]) {
    await productImageService.uploadProductImages(id, files);
    const images = await productRepository.findImagesByProductId(id);
    return {
      data: images,
      message: SuccessMessages.PRODUCT_IMAGES_UPLOADED,
      statusCode: 201,
    };
  },

  /**
   * Thiết lập ảnh chính sản phẩm
   * @param id ID sản phẩm
   * @param imageId ID ảnh sản phẩm
   * @returns Sản phẩm
   */
  async setProductMainImage(id: string, imageId: string) {
    await productImageService.setProductMainImage(id, imageId);
    const images = await productRepository.findImagesByProductId(id);
    return {
      data: images,
      message: SuccessMessages.PRODUCT_MAIN_IMAGE_UPDATED,
    };
  },

  /**
   * Sắp xếp lại ảnh sản phẩm
   * @param id ID sản phẩm
   * @param body Thông tin body
   * @returns Sản phẩm
   */
  async reorderProductImages(id: string, body: unknown) {
    const imageOrders = productImageMapper.parseImageOrdersFromBody(body);
    await productImageService.reorderProductImages(id, imageOrders);
    const images = await productRepository.findImagesByProductId(id);
    return {
      data: images,
      message: SuccessMessages.PRODUCT_IMAGE_ORDER_UPDATED,
    };
  },

  /**
   * Lấy thống kê cửa hàng
   * @returns Thống kê cửa hàng
   */
  async getStoreStats() {
    const [productCount, reviewStats] = await Promise.all([
      productRepository.countActive(),
      productRepository.aggregateReviewStats(),
    ]);
    return {
      data: {
        productCount,
        averageRating: Number(reviewStats.averageRating.toFixed(1)),
        reviewCount: reviewStats.reviewCount,
      },
      message: SuccessMessages.STORE_STATS_RETRIEVED,
    };
  },
};
