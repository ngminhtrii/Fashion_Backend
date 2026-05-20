import { Prisma } from "@prisma/client";
import { generateUniqueSlug } from "../../common/utils/slug";
import { AppError } from "../../exceptions/app-error";
import {
  CreateProductDto,
  UpdateProductDto,
} from "../../dto/product/product.dto";
import { productImageService } from "./product-image.service";
import { productMapper } from "../../mapper/product.mapper";
import {
  buildProductOrderBy,
  buildProductWhere,
  normalizeProductQuery,
} from "../../query/product.query";
import { productRepository } from "../../repository/product.repository";
import { productStockService } from "./product-stock.service";
import { GetProductsQuery, ProductPagination } from "../../types/product.types";
import { PRODUCT_SORT } from "../../common/constants/product.constants";
import { ErrorVi } from "../../common/constants/error-messages.vi";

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

export const productService = {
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
      return { data: result, total: filteredTotal };
    }

    return { data: result, total };
  },

  async getDeletedProducts(pagination: ProductPagination) {
    const [products, total] = await productRepository.findDeleted(pagination);
    return { data: products, total };
  },

  async getProductById(id: string) {
    const product = await productRepository.findById(id);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    return {
      data: productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
      message: "Product retrieved",
    };
  },

  async getProductBySlug(slug: string) {
    const product = await productRepository.findBySlug(slug);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    return {
      data: productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
      message: "Product retrieved",
    };
  },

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
      message: "Product created",
      statusCode: 201,
    };
  },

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
      message: "Product updated",
    };
  },

  async deleteProduct(id: string, deletedById: string) {
    const existing = await productRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    await productRepository.softDelete(id, deletedById);
    return { data: null, message: "Product deleted" };
  },

  async restoreProduct(id: string) {
    const existing = await productRepository.findDeletedById(id);
    if (!existing) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND_TRASH, 404);

    const product = await productRepository.restore(id);
    return { data: product, message: "Product restored" };
  },

  async toggleProductStatus(id: string, isActive: boolean) {
    const existing = await productRepository.findActiveById(id);
    if (!existing) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    const product = await productRepository.updateStatus(id, isActive);
    return {
      data: product,
      message: `Product ${isActive ? "activated" : "deactivated"}`,
    };
  },

  async getProductStockSummary(id: string) {
    const product = await productRepository.findByIdForStockSummary(id);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    return {
      data: productMapper.withSummary(
        product,
        productStockService.computeVariantSummary(product.variants),
      ),
      message: "Stock status refreshed",
    };
  },

  async refreshProductStockStatus(id: string) {
    return this.getProductStockSummary(id);
  },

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
    return { data: reviews, total };
  },

  async deleteProductImage(id: string, imageId: string) {
    const image = await productRepository.findImageById(id, imageId);
    if (!image) throw new AppError(ErrorVi.IMAGE_NOT_FOUND, 404);

    await productImageService.deleteProductImage(id, imageId);
    return { data: null, message: "Image deleted" };
  },

  async uploadProductImages(id: string, files?: UploadedProductFile[]) {
    await productImageService.uploadProductImages(id, files);
    const images = await productRepository.findImagesByProductId(id);
    return { data: images, message: "Images uploaded", statusCode: 201 };
  },

  async setProductMainImage(id: string, imageId: string) {
    await productImageService.setProductMainImage(id, imageId);
    const images = await productRepository.findImagesByProductId(id);
    return { data: images, message: "Main image updated" };
  },

  async reorderProductImages(
    id: string,
    imageOrders: Array<{ id: string; displayOrder: number }>,
  ) {
    await productImageService.reorderProductImages(id, imageOrders);
    const images = await productRepository.findImagesByProductId(id);
    return { data: images, message: "Image order updated" };
  },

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
      message: "Store stats retrieved",
    };
  },
};
