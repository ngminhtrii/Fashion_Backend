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
   * Tìm sản phẩm theo ID
   * @param id ID sản phẩm
   * @returns Chi tiết sản phẩm
   */
  findById(id: string): Promise<ProductDetail | null> {
    return prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: PRODUCT_DETAIL_INCLUDE,
    });
  },

  /**
   * Tìm sản phẩm theo slug
   * @param slug Slug sản phẩm
   * @returns Chi tiết sản phẩm
   */
  findBySlug(slug: string): Promise<ProductDetail | null> {
    return prisma.product.findFirst({
      where: { slug, deletedAt: null },
      include: PRODUCT_DETAIL_INCLUDE,
    });
  },

  /**
   * Tìm sản phẩm theo ID để tổng hợp tồn kho
   * @param id ID sản phẩm
   * @returns Chi tiết tồn kho sản phẩm
   */
  findByIdForStockSummary(id: string): Promise<ProductStockDetail | null> {
    return prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: PRODUCT_STOCK_DETAIL_INCLUDE,
    });
  },

  /**
   * Tìm nhiều sản phẩm
   * @param where Điều kiện tìm kiếm
   * @param pagination Thông tin phân trang
   * @param orderBy Thứ tự sắp xếp
   * @returns Danh sách sản phẩm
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
   * Tìm sản phẩm đã xóa
   * @param pagination Thông tin phân trang
   * @returns Danh sách sản phẩm đã xóa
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
   * Tìm danh mục theo ID
   * @param id ID danh mục
   * @returns Danh mục
   */
  findCategoryById(id: string) {
    return prisma.category.findFirst({ where: { id, deletedAt: null } });
  },

  /**
   * Tìm thương hiệu theo ID
   * @param id ID thương hiệu
   * @returns Thương hiệu
   */
  findBrandById(id: string) {
    return prisma.brand.findFirst({ where: { id, deletedAt: null } });
  },

  /**
   * Tạo sản phẩm
   * @param data Thông tin sản phẩm
   * @returns Sản phẩm
   */
  create(data: ProductCreateData) {
    return prisma.product.create({
      data,
      include: PRODUCT_INCLUDE,
    });
  },

  /**
   * Cập nhật sản phẩm theo ID
   * @param id ID sản phẩm
   * @param data Thông tin sản phẩm
   * @returns Sản phẩm
   */
  updateById(id: string, data: Prisma.ProductUncheckedUpdateInput) {
    return prisma.product.update({
      where: { id },
      data,
      include: PRODUCT_INCLUDE,
    });
  },

  /**
   * Tìm sản phẩm hoạt động theo ID
   * @param id ID sản phẩm
   * @returns Sản phẩm hoạt động
   */
  findActiveById(id: string) {
    return prisma.product.findFirst({ where: { id, deletedAt: null } });
  },

  /**
   * Tìm sản phẩm đã xóa theo ID
   * @param id ID sản phẩm
   * @returns Sản phẩm đã xóa
   */
  findDeletedById(id: string) {
    return prisma.product.findFirst({
      where: { id, deletedAt: { not: null } },
    });
  },

  /**
   * Xóa mềm sản phẩm
   * @param id ID sản phẩm
   * @param deletedById ID người xóa
   * @returns Sản phẩm đã xóa mềm
   */
  softDelete(id: string, deletedById: string) {
    return prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  /**
   * Khôi phục sản phẩm
   * @param id ID sản phẩm
   * @returns Sản phẩm đã khôi phục
   */
  restore(id: string) {
    return prisma.product.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },

  /**
   * Cập nhật trạng thái sản phẩm
   * @param id ID sản phẩm
   * @param isActive Trạng thái sản phẩm
   * @returns Sản phẩm đã cập nhật
   */
  updateStatus(id: string, isActive: boolean) {
    return prisma.product.update({
      where: { id },
      data: { isActive },
    });
  },

  /**
   * Tìm đánh giá sản phẩm
   * @param where Điều kiện tìm kiếm
   * @param pagination Thông tin phân trang
   * @returns Danh sách đánh giá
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
   * Tìm ảnh sản phẩm theo ID
   * @param productId ID sản phẩm
   * @param imageId ID ảnh sản phẩm
   * @returns Ảnh sản phẩm
   */
  findImageById(productId: string, imageId: string) {
    return prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });
  },

  /**
   * Xóa ảnh sản phẩm
   * @param imageId ID ảnh sản phẩm
   * @returns Ảnh sản phẩm đã xóa
   */
  deleteImage(imageId: string) {
    return prisma.productImage.delete({ where: { id: imageId } });
  },

  /**
   * Tìm ảnh sản phẩm tiếp theo
   * @param productId ID sản phẩm
   * @returns Ảnh sản phẩm tiếp theo
   */
  findNextProductImage(productId: string) {
    return prisma.productImage.findFirst({
      where: { productId },
      orderBy: { displayOrder: "asc" },
    });
  },

  /**
   * Đặt ảnh chính sản phẩm
   * @param imageId ID ảnh sản phẩm
   * @returns Ảnh sản phẩm đã cập nhật
   */
  setMainImage(imageId: string) {
    return prisma.productImage.update({
      where: { id: imageId },
      data: { isMain: true },
    });
  },

  /**
   * Tìm ảnh chính sản phẩm
   * @param productId ID sản phẩm
   * @returns Ảnh chính sản phẩm
   */
  findMainImage(productId: string) {
    return prisma.productImage.findFirst({
      where: { productId, isMain: true },
    });
  },

  /**
   * Tìm ảnh cuối cùng theo thứ tự
   * @param productId ID sản phẩm
   * @returns Ảnh cuối cùng theo thứ tự
   */
  findLastImageByOrder(productId: string) {
    return prisma.productImage.findFirst({
      where: { productId },
      orderBy: { displayOrder: "desc" },
    });
  },

  /**
   * Tạo nhiều ảnh sản phẩm
   * @param data Thông tin ảnh sản phẩm
   * @returns Danh sách ảnh sản phẩm
   */
  createManyImages(data: ProductImageCreateData[]) {
    return prisma.productImage.createMany({ data });
  },

  /**
   * Tìm ảnh sản phẩm theo ID sản phẩm
   * @param productId ID sản phẩm
   * @returns Danh sách ảnh sản phẩm
   */
  findImagesByProductId(productId: string) {
    return prisma.productImage.findMany({
      where: { productId },
      orderBy: { displayOrder: "asc" },
    });
  },

  /**
   * Bỏ đặt ảnh chính sản phẩm
   * @param productId ID sản phẩm
   * @returns Danh sách ảnh sản phẩm đã bỏ đặt chính
   */
  unsetMainImages(productId: string) {
    return prisma.productImage.updateMany({
      where: { productId, isMain: true },
      data: { isMain: false },
    });
  },

  /**
   * Sắp xếp lại ảnh sản phẩm
   * @param productId ID sản phẩm
   * @param imageOrders Danh sách thứ tự ảnh
   * @returns Danh sách ảnh sản phẩm đã sắp xếp
   */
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

  /**
   * Đếm số lượng sản phẩm hoạt động
   * @returns Số lượng sản phẩm hoạt động
   */
  countActive() {
    return prisma.product.count({
      where: { isActive: true, deletedAt: null },
    });
  },

  /**
   * Tính toán thống kê đánh giá sản phẩm
   * @returns Thống kê đánh giá sản phẩm
   */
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
