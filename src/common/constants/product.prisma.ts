import { Prisma } from "@prisma/client";

/**
 * Product list / catalog queries
 * @description Include category, brand, images, variants
 * @returns ProductInclude
 */
export const PRODUCT_LIST_INCLUDE = Prisma.validator<Prisma.ProductInclude>()({
  category: {
    select: { id: true, name: true, slug: true, type: true },
  },
  brand: {
    select: { id: true, name: true, slug: true, logoUrl: true },
  },
  images: { where: { isMain: true }, take: 1 },
  variants: {
    where: { deletedAt: null },
    select: {
      id: true,
      price: true,
      percentDiscount: true,
      isActive: true,
      deletedAt: true,
      color: {
        select: {
          id: true,
          name: true,
          code: true,
          colors: true,
          type: true,
        },
      },
      sizes: {
        select: {
          size: { select: { id: true, value: true } },
          quantity: true,
        },
      },
    },
  },
});

/**
 * Public product detail (slug / id)
 * @description Include category, brand, images, variants
 * @returns ProductInclude
 */
export const PRODUCT_DETAIL_INCLUDE = Prisma.validator<Prisma.ProductInclude>()(
  {
    category: { select: { id: true, name: true, slug: true, type: true } },
    brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
    images: { orderBy: { displayOrder: "asc" } },
    variants: {
      where: { deletedAt: null },
      include: {
        color: true,
        images: { orderBy: { displayOrder: "asc" } },
        sizes: {
          include: { size: true },
          orderBy: { size: { value: "asc" } },
        },
      },
    },
  },
);

/**
 * Stock summary payload
 * @description Include category, brand, images, variants
 * @returns ProductInclude
 */
export const PRODUCT_STOCK_DETAIL_INCLUDE =
  Prisma.validator<Prisma.ProductInclude>()({
    category: { select: { id: true, name: true, slug: true, type: true } },
    brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
    images: { orderBy: { displayOrder: "asc" } },
    variants: {
      where: { deletedAt: null },
      include: {
        color: {
          select: {
            id: true,
            name: true,
            code: true,
            colors: true,
            type: true,
          },
        },
        sizes: { include: { size: true } },
      },
    },
  });

/**
 * Soft-deleted products admin list
 * @description Include category, brand
 * @returns ProductInclude
 */
export const PRODUCT_DELETED_LIST_INCLUDE =
  Prisma.validator<Prisma.ProductInclude>()({
    category: { select: { id: true, name: true } },
    brand: { select: { id: true, name: true } },
  });

/**
 * Create / update responses with full related records
 * @description Include images, category, brand
 * @returns ProductInclude
 */
export const PRODUCT_INCLUDE = Prisma.validator<Prisma.ProductInclude>()({
  images: true,
  category: true,
  brand: true,
});

/**
 * Admin product reviews pagination
 * @description Include user, orderItem
 * @returns ReviewInclude
 */
export const REVIEW_WITH_USER_ORDER_ITEM_INCLUDE =
  Prisma.validator<Prisma.ReviewInclude>()({
    user: { select: { id: true, name: true, avatarUrl: true } },
    orderItem: { select: { productName: true, image: true } },
  });
