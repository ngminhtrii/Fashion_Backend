import { Prisma } from "@prisma/client";
import prisma from "../config/database";
import { cloudinary } from "../config/cloudinary";
import { generateUniqueSlug } from "../common/utils/slug";
import { AppError } from "../exceptions/app-error";
import { firstQueryString } from "../common/utils/request";
import { ProductDto } from "../dto/product/product.dto";

const max_product = 99999;

const withProductCodeDisplay = <T extends { productCode?: number | null }>(
  product: T,
) => ({
  ...product,
  productCodeDisplay: product.productCode ?? null,
  productId: product.productCode ?? null,
});

type VariantForSummary = {
  isActive: boolean;
  deletedAt: Date | null;
  price: Prisma.Decimal;
  percentDiscount: number;
  color: { id: string; name: string };
  sizes: { size: { id: string }; quantity: number }[];
};

const computeVariantSummary = (variants: VariantForSummary[]) => {
  const activeVariants = variants.filter(
    (variant) => variant.isActive && !variant.deletedAt,
  );
  const prices = activeVariants.map((variant) => Number(variant.price));
  const min = prices.length ? Math.min(...prices) : 0;
  const max = prices.length ? Math.max(...prices) : 0;
  const uniqueColors = [
    ...new Map(
      activeVariants.map((variant) => [variant.color.id, variant.color]),
    ).values(),
  ];
  const allSizeIds = new Set(
    activeVariants.flatMap((variant) =>
      variant.sizes.map((size) => size.size.id),
    ),
  );
  const maxDiscount = activeVariants.reduce(
    (acc, variant) => Math.max(acc, variant.percentDiscount),
    0,
  );
  const totalQty = activeVariants.reduce(
    (acc, variant) =>
      acc + variant.sizes.reduce((qty, size) => qty + size.quantity, 0),
    0,
  );

  return {
    variantSummary: {
      total: variants.length,
      active: activeVariants.length,
      colors: uniqueColors,
      colorCount: uniqueColors.length,
      sizeCount: allSizeIds.size,
      priceRange: { min, max, isSinglePrice: min === max },
      discount: { hasDiscount: maxDiscount > 0, maxPercent: maxDiscount },
    },
    totalQuantity: totalQty,
    stockStatus:
      totalQty === 0
        ? "out_of_stock"
        : totalQty <= 10
          ? "low_stock"
          : "in_stock",
  };
};

type GetProductsQuery = {
  category?: string;
  brand?: string;
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  stockStatus?: "in_stock" | "low_stock" | "out_of_stock";
  sort?: "price_asc" | "newest" | "rating";
  includeInactive?: "true" | "false";
};

const getProductWithVariants = async (where: { id?: string; slug?: string }) =>
  prisma.product.findFirst({
    where: { ...where, deletedAt: null },
    include: {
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
  });

const normalizeQuery = (query: GetProductsQuery) => ({
  categoryId: firstQueryString(query.category),
  brandId: firstQueryString(query.brand),
  searchTerm: firstQueryString(query.search),
  minPriceVal: firstQueryString(query.minPrice),
  maxPriceVal: firstQueryString(query.maxPrice),
  stockStatusVal: firstQueryString(query.stockStatus),
  includeInactiveFlag: firstQueryString(query.includeInactive) === "true",
  sortVal: firstQueryString(query.sort),
});

export const productService = {
  async getProducts(
    query: GetProductsQuery,
    pagination: { skip: number; limit: number },
  ) {
    const {
      categoryId,
      brandId,
      searchTerm,
      minPriceVal,
      maxPriceVal,
      stockStatusVal,
      includeInactiveFlag,
      sortVal,
    } = normalizeQuery(query);

    const where: Record<string, unknown> = { deletedAt: null };
    if (!includeInactiveFlag) where.isActive = true;
    if (categoryId) where.categoryId = categoryId;
    if (brandId) where.brandId = brandId;
    if (searchTerm) where.name = { contains: searchTerm, mode: "insensitive" };

    const orderBy: Record<string, string> = {};
    if (sortVal === "price_asc") orderBy.id = "asc";
    else if (sortVal === "newest") orderBy.createdAt = "desc";
    else if (sortVal === "rating") orderBy.rating = "desc";
    else orderBy.createdAt = "desc";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: where as any,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: orderBy as any,
        include: {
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
        },
      }),
      prisma.product.count({ where: where as any }),
    ]);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: any[] = products.map((product: any) => {
      const summary = computeVariantSummary(product.variants);
      return withProductCodeDisplay({ ...product, ...summary });
    });

    if (minPriceVal || maxPriceVal) {
      result = result.filter((product) => {
        const { min, max } = product.variantSummary.priceRange;
        if (minPriceVal && max < Number(minPriceVal)) return false;
        if (maxPriceVal && min > Number(maxPriceVal)) return false;
        return true;
      });
    }

    if (stockStatusVal) {
      result = result.filter(
        (product) => product.stockStatus === stockStatusVal,
      );
    }

    return { data: result, total };
  },

  async getDeletedProducts(pagination: { skip: number; limit: number }) {
    const [products, total] = await Promise.all([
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

    return {
      data: products.map((product) => withProductCodeDisplay(product)),
      total,
    };
  },

  async getProductById(id: string) {
    const product = await getProductWithVariants({ id });
    if (!product) throw new AppError("Product not found", 404);
    const summary = computeVariantSummary(product.variants);
    return {
      data: withProductCodeDisplay({ ...product, ...summary }),
      message: "Product retrieved",
    };
  },

  async getProductBySlug(slug: string) {
    const product = await getProductWithVariants({ slug });
    if (!product) throw new AppError("Product not found", 404);
    const summary = computeVariantSummary(product.variants);
    return {
      data: withProductCodeDisplay({ ...product, ...summary }),
      message: "Product retrieved",
    };
  },

  async createProduct(
    data: ProductDto,
    files?: (Express.Multer.File & { path: string; filename: string })[],
  ) {
    const [category, brand] = await Promise.all([
      prisma.category.findFirst({
        where: { id: data.categoryId, deletedAt: null },
      }),
      prisma.brand.findFirst({ where: { id: data.brandId, deletedAt: null } }),
    ]);

    if (!category) throw new AppError("Category not found", 404);
    if (!brand) throw new AppError("Brand not found", 404);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const slug = await generateUniqueSlug(data.name, "product");
        const product = await prisma.$transaction(async (tx) => {
          const latestWithCode = await tx.product.findFirst({
            where: { productCode: { not: null } },
            select: { productCode: true },
            orderBy: { productCode: "desc" },
          });

          const nextProductCode = (latestWithCode?.productCode ?? 0) + 1;
          if (nextProductCode > max_product)
            throw new AppError("Product code limit reached (max 99999)", 500);

          return tx.product.create({
            data: {
              ...data,
              slug,
              productCode: nextProductCode,
              images: files?.length
                ? {
                    create: files.map((file, index) => ({
                      url: file.path,
                      publicId: file.filename,
                      isMain: index === 0,
                      displayOrder: index,
                    })),
                  }
                : undefined,
            },
            include: { images: true, category: true, brand: true },
          });
        });

        return {
          data: withProductCodeDisplay(product),
          message: "Product created",
          statusCode: 201,
        };
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        )
          continue;
        throw error;
      }
    }

    throw new AppError(
      "Could not generate product code. Please try again.",
      500,
    );
  },

  async updateProduct(id: string, payload: Partial<ProductDto>) {
    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) throw new AppError("Product not found", 404);

    let slug = existing.slug;
    if (payload.name && payload.name !== existing.name)
      slug = await generateUniqueSlug(payload.name, "product", id);

    const product = await prisma.product.update({
      where: { id },
      data: { ...payload, slug },
      include: { images: true, category: true, brand: true },
    });

    return {
      data: withProductCodeDisplay(product),
      message: "Product updated",
    };
  },

  async deleteProduct(id: string, deletedById: string) {
    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) throw new AppError("Product not found", 404);

    await prisma.product.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById },
    });
    return { data: null, message: "Product deleted" };
  },

  async restoreProduct(id: string) {
    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: { not: null } },
    });
    if (!existing) throw new AppError("Product not found in trash", 404);

    const product = await prisma.product.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
    return {
      data: withProductCodeDisplay(product),
      message: "Product restored",
    };
  },

  async toggleProductStatus(id: string, isActive: boolean) {
    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) throw new AppError("Product not found", 404);

    const product = await prisma.product.update({
      where: { id },
      data: { isActive },
    });
    return {
      data: withProductCodeDisplay(product),
      message: `Product ${isActive ? "activated" : "deactivated"}`,
    };
  },

  async refreshProductStockStatus(id: string) {
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: {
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
      },
    });

    if (!product) throw new AppError("Product not found", 404);

    const summary = computeVariantSummary(product.variants);
    return {
      data: withProductCodeDisplay({ ...product, ...summary }),
      message: "Stock status refreshed",
    };
  },

  async getProductReviews(
    id: string,
    query: { rating?: string },
    pagination: { skip: number; limit: number },
  ) {
    const ratingRaw = firstQueryString(query.rating);
    const rating = ratingRaw ? parseInt(ratingRaw, 10) : undefined;

    const where = {
      productId: id,
      deletedAt: null,
      isActive: true,
      ...(rating && { rating }),
    };

    const [reviews, total] = await Promise.all([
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

    return { data: reviews, total };
  },

  async deleteProductImage(id: string, imageId: string) {
    const image = await prisma.productImage.findFirst({
      where: { id: imageId, productId: id },
    });
    if (!image) throw new AppError("Image not found", 404);

    await cloudinary.uploader.destroy(image.publicId as string).catch(() => {});
    await prisma.productImage.delete({ where: { id: imageId } });

    if (image.isMain) {
      const nextImage = await prisma.productImage.findFirst({
        where: { productId: id },
        orderBy: { displayOrder: "asc" },
      });
      if (nextImage)
        await prisma.productImage.update({
          where: { id: nextImage.id },
          data: { isMain: true },
        });
    }

    return { data: null, message: "Image deleted" };
  },
};
