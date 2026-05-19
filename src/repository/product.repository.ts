import { Prisma } from "@prisma/client";
import prisma from "../config/database";
import {
  PRODUCT_DELETED_LIST_INCLUDE,
  PRODUCT_DETAIL_INCLUDE,
  PRODUCT_INCLUDE,
  PRODUCT_LIST_INCLUDE,
  PRODUCT_STOCK_DETAIL_INCLUDE,
  REVIEW_WITH_USER_ORDER_ITEM_INCLUDE,
} from "../common/constants/product.prisma";
import {
  ProductDetail,
  ProductListItem,
  ProductPagination,
  ProductStockDetail,
} from "../types/product.types";

type ProductCreateData = {
  name: string;
  description: string;
  categoryId: string;
  brandId: string;
  slug: string;
  images?: {
    create: {
      url: string;
      publicId: string;
      isMain: boolean;
      displayOrder: number;
    }[];
  };
};

type ProductImageCreateData = {
  productId: string;
  url: string;
  publicId: string;
  isMain: boolean;
  displayOrder: number;
};

export const productRepository = {
  /**
   * Find a product by its ID
   * @param id - The ID of the product to find
   * @returns The product detail
   */
  findById(id: string): Promise<ProductDetail | null> {
    return prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: PRODUCT_DETAIL_INCLUDE,
    });
  },

  /**
   * Find a product by its slug
   * @param slug - The slug of the product to find
   * @returns The product detail
   */
  findBySlug(slug: string): Promise<ProductDetail | null> {
    return prisma.product.findFirst({
      where: { slug, deletedAt: null },
      include: PRODUCT_DETAIL_INCLUDE,
    });
  },

  /**
   * Find a product by its ID for stock summary
   * @param id - The ID of the product to find
   * @returns The product stock detail
   */
  findByIdForStockSummary(id: string): Promise<ProductStockDetail | null> {
    return prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: PRODUCT_STOCK_DETAIL_INCLUDE,
    });
  },

  /**
   * Find many products
   * @param where - The where clause
   * @param pagination - The pagination
   * @param orderBy - The order by clause
   * @returns The products
   */
  findMany(
    where: Prisma.ProductWhereInput,
    pagination: ProductPagination,
    orderBy: Prisma.ProductOrderByWithRelationInput,
  ): Promise<[ProductListItem[], number]> {
    return Promise.all([
      prisma.product.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy,
        include: PRODUCT_LIST_INCLUDE,
      }),
      prisma.product.count({ where }),
    ]);
  },

  /**
   * Find deleted products
   * @param pagination - The pagination
   * @returns The deleted products
   */
  findDeleted(pagination: ProductPagination) {
    return Promise.all([
      prisma.product.findMany({
        where: { deletedAt: { not: null } },
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { deletedAt: "desc" },
        include: PRODUCT_DELETED_LIST_INCLUDE,
      }),
      prisma.product.count({ where: { deletedAt: { not: null } } }),
    ]);
  },

  /**
   * Find a category by its ID
   * @param id - The ID of the category to find
   * @returns The category
   */
  findCategoryById(id: string) {
    return prisma.category.findFirst({ where: { id, deletedAt: null } });
  },

  /**
   * Find a brand by its ID
   * @param id - The ID of the brand to find
   * @returns The brand
   */
  findBrandById(id: string) {
    return prisma.brand.findFirst({ where: { id, deletedAt: null } });
  },

  /**
   * Create a product
   * @param data - The data to create the product
   * @returns The created product
   */
  create(data: ProductCreateData) {
    return prisma.product.create({
      data,
      include: PRODUCT_INCLUDE,
    });
  },

  /**
   * Update a product by its ID
   * @param id - The ID of the product to update
   * @param data - The data to update the product
   * @returns The updated product
   */
  updateById(id: string, data: Prisma.ProductUncheckedUpdateInput) {
    return prisma.product.update({
      where: { id },
      data,
      include: PRODUCT_INCLUDE,
    });
  },

  /**
   * Find an active product by its ID
   * @param id - The ID of the product to find
   * @returns The active product
   */
  findActiveById(id: string) {
    return prisma.product.findFirst({ where: { id, deletedAt: null } });
  },

  /**
   * Find a deleted product by its ID
   * @param id - The ID of the product to find
   * @returns The deleted product
   */
  findDeletedById(id: string) {
    return prisma.product.findFirst({
      where: { id, deletedAt: { not: null } },
    });
  },

  /**
   * Soft delete a product
   * @param id - The ID of the product to soft delete
   * @param deletedById - The ID of the user who deleted the product
   * @returns The soft deleted product
   */
  softDelete(id: string, deletedById: string) {
    return prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  /**
   * Restore a product
   * @param id - The ID of the product to restore
   * @returns The restored product
   */
  restore(id: string) {
    return prisma.product.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },

  /**
   * Update the status of a product
   * @param id - The ID of the product to update
   * @param isActive - The new status of the product
   * @returns The updated product
   */
  updateStatus(id: string, isActive: boolean) {
    return prisma.product.update({
      where: { id },
      data: { isActive },
    });
  },

  /**
   * Find reviews for a product
   * @param where - The where clause
   * @param pagination - The pagination
   * @returns The reviews
   */
  findReviews(where: Prisma.ReviewWhereInput, pagination: ProductPagination) {
    return Promise.all([
      prisma.review.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        include: REVIEW_WITH_USER_ORDER_ITEM_INCLUDE,
        orderBy: { createdAt: "desc" },
      }),
      prisma.review.count({ where }),
    ]);
  },

  /**
   * Find an image by its ID
   * @param productId - The ID of the product
   * @param imageId - The ID of the image to find
   * @returns The image
   */
  findImageById(productId: string, imageId: string) {
    return prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });
  },

  /**
   * Delete an image
   * @param imageId - The ID of the image to delete
   * @returns The deleted image
   */
  deleteImage(imageId: string) {
    return prisma.productImage.delete({ where: { id: imageId } });
  },

  /**
   * Find the next image for a product
   * @param productId - The ID of the product
   * @returns The next image
   */
  findNextProductImage(productId: string) {
    return prisma.productImage.findFirst({
      where: { productId },
      orderBy: { displayOrder: "asc" },
    });
  },

  /**
   * Set the main image for a product
   * @param imageId - The ID of the image to set as main
   * @returns The updated image
   */
  setMainImage(imageId: string) {
    return prisma.productImage.update({
      where: { id: imageId },
      data: { isMain: true },
    });
  },

  findMainImage(productId: string) {
    return prisma.productImage.findFirst({
      where: { productId, isMain: true },
    });
  },

  findLastImageByOrder(productId: string) {
    return prisma.productImage.findFirst({
      where: { productId },
      orderBy: { displayOrder: "desc" },
    });
  },

  createManyImages(data: ProductImageCreateData[]) {
    return prisma.productImage.createMany({ data });
  },

  findImagesByProductId(productId: string) {
    return prisma.productImage.findMany({
      where: { productId },
      orderBy: { displayOrder: "asc" },
    });
  },

  unsetMainImages(productId: string) {
    return prisma.productImage.updateMany({
      where: { productId, isMain: true },
      data: { isMain: false },
    });
  },

  reorderImages(
    productId: string,
    imageOrders: Array<{ id: string; displayOrder: number }>,
  ) {
    return prisma.$transaction(
      imageOrders.map((item) =>
        prisma.productImage.updateMany({
          where: { id: item.id, productId },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );
  },

  countActive() {
    return prisma.product.count({
      where: { isActive: true, deletedAt: null },
    });
  },

  async aggregateReviewStats() {
    const agg = await prisma.review.aggregate({
      where: { isActive: true, deletedAt: null },
      _avg: { rating: true },
      _count: { id: true },
    });
    return {
      averageRating: agg._avg.rating ?? 0,
      reviewCount: agg._count.id ?? 0,
    };
  },
};
