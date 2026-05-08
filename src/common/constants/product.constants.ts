import { Prisma } from "@prisma/client";

export const LOW_STOCK_THRESHOLD = 10;

export const STOCK_STATUS = {
  IN_STOCK: "in_stock",
  LOW_STOCK: "low_stock",
  OUT_OF_STOCK: "out_of_stock",
} as const;

export const PRODUCT_SORT = {
  PRICE_ASC: "price_asc",
  NEWEST: "newest",
  RATING: "rating",
} as const;

export const productListInclude = Prisma.validator<Prisma.ProductInclude>()({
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

export const productDetailInclude = Prisma.validator<Prisma.ProductInclude>()({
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
});

export const productStockDetailInclude = Prisma.validator<Prisma.ProductInclude>()({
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
