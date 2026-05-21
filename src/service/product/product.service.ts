import { Prisma } from "@prisma/client";
import { generateUniqueSlug } from "../../common/utils/slug";
import { AppError } from "../../exceptions/app-error";
import {
  CreateProductDto,
  UpdateProductDto,
} from "../../dto/product/product.dto";
import { firstQueryString } from "../../common/utils/request";
import { productImageService } from "./product-image.service";
import { productMapper } from "../../mapper/product.mapper";
import { productRepository } from "../../repository/product.repository";
import { productStockService } from "./product-stock.service";
import { GetProductsQuery, ProductPagination } from "../../types/product.types";
import { PRODUCT_SORT } from "../../common/constants/product.constants";
import { ErrorVi } from "../../common/constants/error-messages.vi";
import { SuccessVi } from "../../common/constants/success-messages.vi";

type NormalizedProductQuery = {
  categoryId?: string;
  categorySlug?: string;
  brandId?: string;
  searchTerm?: string;
  minPriceVal?: string;
  maxPriceVal?: string;
  stockStatusVal?: string;
  includeInactiveFlag: boolean;
  sortVal?: string;
};

const normalizeProductQuery = (
  query: GetProductsQuery,
): NormalizedProductQuery => ({
  categoryId: firstQueryString(query.category),
  categorySlug: firstQueryString(query.categorySlug),
  brandId: firstQueryString(query.brand),
  searchTerm: firstQueryString(query.search),
  minPriceVal: firstQueryString(query.minPrice),
  maxPriceVal: firstQueryString(query.maxPrice),
  stockStatusVal: firstQueryString(query.stockStatus),
  includeInactiveFlag: firstQueryString(query.includeInactive) === "true",
  sortVal: firstQueryString(query.sort),
});

const buildProductWhere = (
  query: NormalizedProductQuery,
): Prisma.ProductWhereInput => {
  const where: Prisma.ProductWhereInput = { deletedAt: null };

  if (!query.includeInactiveFlag) where.isActive = true;
  if (query.categorySlug) {
    where.category = {
      slug: query.categorySlug,
      deletedAt: null,
      ...(!query.includeInactiveFlag ? { isActive: true } : {}),
    };
  } else if (query.categoryId) {
    where.categoryId = query.categoryId;
  }
  if (query.brandId) where.brandId = query.brandId;
  if (query.searchTerm) {
    where.OR = [
      { name: { contains: query.searchTerm, mode: "insensitive" } },
      { description: { contains: query.searchTerm, mode: "insensitive" } },
    ];
  }

  return where;
};

const buildProductOrderBy = (
  sortVal?: string,
): Prisma.ProductOrderByWithRelationInput => {
  if (
    sortVal === PRODUCT_SORT.PRICE_ASC ||
    sortVal === PRODUCT_SORT.PRICE_DESC
  ) {
    return { createdAt: "desc" };
  }
  if (sortVal === PRODUCT_SORT.NEWEST) return { createdAt: "desc" };
  if (sortVal === PRODUCT_SORT.RATING) return { rating: "desc" };
  return { createdAt: "desc" };
};

const PRICE_SORT_FETCH_CAP = 2000;

type UploadedProductFile = Express.Multer.File & {
  path: string;
  filename: string;
};

const mapCreateImages = (files?: UploadedProductFile[]) =>
  files?.length
    ? {
        create: files.map((file, index) => ({
          url: file.path,
          publicId: file.filename,
          isMain: index === 0,
          displayOrder: index,
        })),
      }
    : undefined;

const parseImageOrdersFromBody = (
  body: unknown,
): Array<{ id: string; displayOrder: number }> => {
  const rawOrders = Array.isArray(body)
    ? body
    : Array.isArray((body as { imageOrders?: unknown })?.imageOrders)
      ? (body as { imageOrders: unknown[] }).imageOrders
      : [];

  return rawOrders
    .map((item: { _id?: string; id?: string; displayOrder?: number }) => ({
      id: item._id || item.id || "",
      displayOrder: Number(item.displayOrder),
    }))
    .filter((item) => item.id && Number.isFinite(item.displayOrder));
};

export const productService = {
  /**
   * Lấy danh sách sản phẩm
   * @param query Query
   * @param pagination Pagination
   * @returns Promise<{ data: Product[]; total: number; message: string }>
   */
  async getProducts(query: GetProductsQuery, pagination: ProductPagination) {
    const normalizedQuery = normalizeProductQuery(query);
    const where = buildProductWhere(normalizedQuery);
    const orderBy = buildProductOrderBy(normalizedQuery.sortVal);

    const isPriceSort =
      normalizedQuery.sortVal === PRODUCT_SORT.PRICE_ASC ||
      normalizedQuery.sortVal === PRODUCT_SORT.PRICE_DESC;

    const listPagination = isPriceSort
      ? { skip: 0, limit: PRICE_SORT_FETCH_CAP }
      : pagination;

    const [products, total] = await productRepository.findMany(
      where,
      listPagination,
      orderBy,
    );

    let result = products.map((product) =>
      productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
    );

    if (normalizedQuery.minPriceVal || normalizedQuery.maxPriceVal) {
      result = result.filter((product) => {
        const { min, max } = product.variantSummary.priceRange;
        if (
          normalizedQuery.minPriceVal &&
          max < Number(normalizedQuery.minPriceVal)
        )
          return false;
        if (
          normalizedQuery.maxPriceVal &&
          min > Number(normalizedQuery.maxPriceVal)
        )
          return false;
        return true;
      });
    }

    if (normalizedQuery.stockStatusVal) {
      result = result.filter(
        (product) => product.stockStatus === normalizedQuery.stockStatusVal,
      );
    }

    if (isPriceSort) {
      const dir = normalizedQuery.sortVal === PRODUCT_SORT.PRICE_ASC ? 1 : -1;
      result.sort((a, b) => {
        const minA = a.variantSummary?.priceRange?.min ?? 0;
        const minB = b.variantSummary?.priceRange?.min ?? 0;
        return (minA - minB) * dir;
      });
      const filteredTotal = result.length;
      result = result.slice(
        pagination.skip,
        pagination.skip + pagination.limit,
      );
      return {
        data: result,
        total: filteredTotal,
        message: SuccessVi.LIST_RETRIEVED,
      };
    }

    return { data: result, total, message: SuccessVi.LIST_RETRIEVED };
  },

  /**
   * Lấy danh sách sản phẩm đã xóa
   * @param pagination Pagination
   * @returns Promise<{ data: Product[]; total: number; message: string }>
   */
  async getDeletedProducts(pagination: ProductPagination) {
    const [products, total] = await productRepository.findDeleted(pagination);
    return { data: products, total, message: SuccessVi.LIST_RETRIEVED };
  },

  /**
   * Lấy sản phẩm theo ID
   * @param id ID sản phẩm
   * @returns Promise<{ data: Product; message: string }>
   */
  async getProductById(id: string) {
    const product = await productRepository.findById(id);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    return {
      data: productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
      message: SuccessVi.PRODUCT_RETRIEVED,
    };
  },

  /**
   * Lấy sản phẩm theo slug
   * @param slug Slug sản phẩm
   * @returns Promise<{ data: Product; message: string }>
   */
  async getProductBySlug(slug: string) {
    const product = await productRepository.findBySlug(slug);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    return {
      data: productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
      message: SuccessVi.PRODUCT_RETRIEVED,
    };
  },

  /**
   * Tạo sản phẩm
   * @param data Data
   * @param files Files
   * @returns Promise<{ data: Product; message: string; statusCode: number }>
   */
  async createProduct(data: CreateProductDto, files?: UploadedProductFile[]) {
    const categoryId = String(data.categoryId);
    const brandId = String(data.brandId);
    const [category, brand] = await Promise.all([
      productRepository.findCategoryById(categoryId),
      productRepository.findBrandById(brandId),
    ]);

    if (!category) throw new AppError(ErrorVi.CATEGORY_NOT_FOUND, 404);
    if (!brand) throw new AppError(ErrorVi.BRAND_NOT_FOUND, 404);

    const slug = await generateUniqueSlug(data.name, "product");
    const product = await productRepository.create({
      name: data.name,
      description: data.description,
      categoryId,
      brandId,
      slug,
      images: mapCreateImages(files),
    });

    return {
      data: product,
      message: SuccessVi.PRODUCT_CREATED,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật sản phẩm
   * @param id ID sản phẩm
   * @param payload Payload
   * @returns Promise<{ data: Product; message: string }>
   */
  async updateProduct(id: string, payload: UpdateProductDto) {
    const existing = await productRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    let slug = existing.slug;
    if (payload.name && payload.name !== existing.name) {
      slug = await generateUniqueSlug(payload.name, "product", id);
    }

    const updateData: Prisma.ProductUncheckedUpdateInput = {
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
      slug,
    };

    const product = await productRepository.updateById(id, updateData);

    return {
      data: product,
      message: SuccessVi.PRODUCT_UPDATED,
    };
  },

  /**
   * Xóa sản phẩm
   * @param id ID sản phẩm
   * @param deletedById ID người xóa
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteProduct(id: string, deletedById: string) {
    const existing = await productRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    await productRepository.softDelete(id, deletedById);
    return { data: null, message: SuccessVi.PRODUCT_DELETED };
  },

  /**
   * Khôi phục sản phẩm
   * @param id ID sản phẩm
   * @returns Promise<{ data: Product; message: string }>
   */
  async restoreProduct(id: string) {
    const existing = await productRepository.findDeletedById(id);
    if (!existing) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND_TRASH, 404);

    const product = await productRepository.restore(id);
    return { data: product, message: SuccessVi.PRODUCT_RESTORED };
  },

  /**
   * Bật/tắt trạng thái sản phẩm
   * @param id ID sản phẩm
   * @param isActive Trạng thái
   * @returns Promise<{ data: Product; message: string }>
   */
  async toggleProductStatus(id: string, isActive: boolean) {
    const existing = await productRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    const product = await productRepository.updateStatus(id, isActive);
    return {
      data: product,
      message: isActive
        ? SuccessVi.PRODUCT_ACTIVATED
        : SuccessVi.PRODUCT_DEACTIVATED,
    };
  },

  /**
   * Lấy tổng quan kho hàng sản phẩm
   * @param id ID sản phẩm
   * @returns Promise<{ data: Product; message: string }>
   */
  async getProductStockSummary(id: string) {
    const product = await productRepository.findByIdForStockSummary(id);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    return {
      data: productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
      message: SuccessVi.PRODUCT_STOCK_REFRESHED,
    };
  },

  /**
   * Cập nhật trạng thái kho hàng sản phẩm
   * @param id ID sản phẩm
   * @returns Promise<{ data: Product; message: string }>
   */
  async refreshProductStockStatus(id: string) {
    return this.getProductStockSummary(id);
  },

  /**
   * Lấy danh sách đánh giá sản phẩm
   * @param id ID sản phẩm
   * @param query Query
   * @param pagination Pagination
   * @returns Promise<{ data: Review[]; total: number; message: string }>
   */
  async getProductReviews(
    id: string,
    query: { rating?: string },
    pagination: ProductPagination,
  ) {
    const rating = query.rating ? parseInt(query.rating, 10) : undefined;
    const where: Prisma.ReviewWhereInput = {
      productId: id,
      deletedAt: null,
      isActive: true,
      ...(rating && { rating }),
    };

    const [reviews, total] = await productRepository.findReviews(
      where,
      pagination,
    );
    return { data: reviews, total, message: SuccessVi.LIST_RETRIEVED };
  },

  /**
   * Xóa ảnh sản phẩm
   * @param id ID sản phẩm
   * @param imageId ID ảnh sản phẩm
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteProductImage(id: string, imageId: string) {
    const image = await productRepository.findImageById(id, imageId);
    if (!image) throw new AppError(ErrorVi.IMAGE_NOT_FOUND, 404);

    await productImageService.deleteProductImage(id, imageId);
    return { data: null, message: SuccessVi.PRODUCT_IMAGE_DELETED };
  },

  /**
   * Tải ảnh sản phẩm
   * @param id ID sản phẩm
   * @param files Files
   * @returns Promise<{ data: ProductImage[]; message: string; statusCode: number }>
   */
  async uploadProductImages(id: string, files?: UploadedProductFile[]) {
    await productImageService.uploadProductImages(id, files);
    const images = await productRepository.findImagesByProductId(id);
    return {
      data: images,
      message: SuccessVi.PRODUCT_IMAGES_UPLOADED,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật ảnh chính sản phẩm
   * @param id ID sản phẩm
   * @param imageId ID ảnh sản phẩm
   * @returns Promise<{ data: ProductImage[]; message: string }>
   */
  async setProductMainImage(id: string, imageId: string) {
    await productImageService.setProductMainImage(id, imageId);
    const images = await productRepository.findImagesByProductId(id);
    return { data: images, message: SuccessVi.PRODUCT_MAIN_IMAGE_UPDATED };
  },

  /**
   * Sắp xếp lại ảnh sản phẩm
   * @param id ID sản phẩm
   * @param body Body
   * @returns Promise<{ data: ProductImage[]; message: string }>
   */
  async reorderProductImages(id: string, body: unknown) {
    const imageOrders = parseImageOrdersFromBody(body);
    await productImageService.reorderProductImages(id, imageOrders);
    const images = await productRepository.findImagesByProductId(id);
    return { data: images, message: SuccessVi.PRODUCT_IMAGE_ORDER_UPDATED };
  },

  /**
   * Lấy thống kê cửa hàng
   * @returns Promise<{ data: { productCount: number; averageRating: number; reviewCount: number }; message: string }>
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
      message: SuccessVi.STORE_STATS_RETRIEVED,
    };
  },
};
