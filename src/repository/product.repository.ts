import { Prisma } from "@prisma/client";
import prisma from "../config/database";
import {
  productDetailInclude,
  productListInclude,
  productStockDetailInclude,
} from "../common/constants/product.constants";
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

export const productRepository = {
  findById(id: string): Promise<ProductDetail | null> {
    return prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: productDetailInclude,
    });
  },

  findBySlug(slug: string): Promise<ProductDetail | null> {
    return prisma.product.findFirst({
      where: { slug, deletedAt: null },
      include: productDetailInclude,
    });
  },

  findByIdForStockSummary(id: string): Promise<ProductStockDetail | null> {
    return prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: productStockDetailInclude,
    });
  },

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
        include: productListInclude,
      }),
      prisma.product.count({ where }),
    ]);
  },

  findDeleted(pagination: ProductPagination) {
    return Promise.all([
      prisma.product.findMany({
        where: { deletedAt: { not: null } },
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { deletedAt: "desc" },
        include: {
          category: { select: { id: true, name: true } },
          brand: { select: { id: true, name: true } },
        },
      }),
      prisma.product.count({ where: { deletedAt: { not: null } } }),
    ]);
  },

  findCategoryById(id: string) {
    return prisma.category.findFirst({ where: { id, deletedAt: null } });
  },

  findBrandById(id: string) {
    return prisma.brand.findFirst({ where: { id, deletedAt: null } });
  },

  create(data: ProductCreateData) {
    return prisma.product.create({
      data,
      include: { images: true, category: true, brand: true },
    });
  },

  updateById(id: string, data: Prisma.ProductUncheckedUpdateInput) {
    return prisma.product.update({
      where: { id },
      data,
      include: { images: true, category: true, brand: true },
    });
  },

  findActiveById(id: string) {
    return prisma.product.findFirst({ where: { id, deletedAt: null } });
  },

  findDeletedById(id: string) {
    return prisma.product.findFirst({
      where: { id, deletedAt: { not: null } },
    });
  },

  softDelete(id: string, deletedById: string) {
    return prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
  },

  restore(id: string) {
    return prisma.product.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
  },

  updateStatus(id: string, isActive: boolean) {
    return prisma.product.update({
      where: { id },
      data: { isActive },
    });
  },

  findReviews(
    where: Prisma.ReviewWhereInput,
    pagination: ProductPagination,
  ) {
    return Promise.all([
      prisma.review.findMany({
        where,
        skip: pagination.skip,
        take: pagination.limit,
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          orderItem: { select: { productName: true, image: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.review.count({ where }),
    ]);
  },

  findImageById(productId: string, imageId: string) {
    return prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });
  },

  deleteImage(imageId: string) {
    return prisma.productImage.delete({ where: { id: imageId } });
  },

  findNextProductImage(productId: string) {
    return prisma.productImage.findFirst({
      where: { productId },
      orderBy: { displayOrder: "asc" },
    });
  },

  setMainImage(imageId: string) {
    return prisma.productImage.update({
      where: { id: imageId },
      data: { isMain: true },
    });
  },
};
