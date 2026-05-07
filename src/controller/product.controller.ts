import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../config/database';
import { cloudinary } from '../config/cloudinary';
import { successResponse, errorResponse, paginatedResponse, buildPagination } from '../common/utils/response';
import { getPaginationParams } from '../common/utils/pagination';
import { generateUniqueSlug } from '../common/utils/slug';
import { readPathParam, firstQueryString } from '../common/utils/request';
import { AuthRequest } from '../middleware/auth.middleware';

type VariantForSummary = {
  isActive: boolean;
  deletedAt: Date | null;
  price: Decimal;
  percentDiscount: number;
  color: { id: string; name: string };
  sizes: { size: { id: string }; quantity: number }[];
};

const PRODUCT_CODE_MAX = 99999;
const formatProductCode = (code?: number | null) => (code ? String(code).padStart(5, '0') : null);
const withProductCodeDisplay = <T extends { productCode?: number | null }>(product: T) => ({
  ...product,
  productCodeDisplay: formatProductCode(product.productCode ?? null),
  productId: product.productCode ? `PRD${String(product.productCode).padStart(5, '0')}` : null,
});

const computeVariantSummary = (variants: VariantForSummary[]) => {
  const activeVariants = variants.filter((v) => v.isActive && !v.deletedAt);
  const prices = activeVariants.map((v) => Number(v.price));
  const min = prices.length ? Math.min(...prices) : 0;
  const max = prices.length ? Math.max(...prices) : 0;
  const uniqueColors = [...new Map(activeVariants.map((v) => [v.color.id, v.color])).values()];
  const allSizeIds = new Set(activeVariants.flatMap((v) => v.sizes.map((s) => s.size.id)));
  const maxDiscount = activeVariants.reduce((acc, v) => Math.max(acc, v.percentDiscount), 0);
  const totalQty = activeVariants.reduce((acc, v) => acc + v.sizes.reduce((a, s) => a + s.quantity, 0), 0);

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
    stockStatus: totalQty === 0 ? 'out_of_stock' : totalQty <= 10 ? 'low_stock' : 'in_stock',
  };
};

export const getProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { category, brand, search, minPrice, maxPrice, stockStatus, sort, includeInactive } = req.query;

    const categoryId = Array.isArray(category) ? category[0] : category;
    const brandId = Array.isArray(brand) ? brand[0] : brand;
    const searchTerm = Array.isArray(search) ? search[0] : search;

    const includeInactiveFlag = (Array.isArray(includeInactive) ? includeInactive[0] : includeInactive) === 'true';
    const where: Record<string, unknown> = { deletedAt: null };
    if (!includeInactiveFlag) {
      where.isActive = true;
    }

    if (categoryId) where.categoryId = categoryId;
    if (brandId) where.brandId = brandId;
    if (searchTerm) where.name = { contains: searchTerm, mode: 'insensitive' };

    const orderBy: Record<string, string> = {};
    if (sort === 'price_asc') orderBy.id = 'asc';
    else if (sort === 'newest') orderBy.createdAt = 'desc';
    else if (sort === 'rating') orderBy.rating = 'desc';
    else orderBy.createdAt = 'desc';

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: where as any,
        skip, take: limit, orderBy: orderBy as any,
        include: {
          category: { select: { id: true, name: true, slug: true, type: true } },
          brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
          images: { where: { isMain: true }, take: 1 },
          variants: {
            where: { deletedAt: null },
            select: {
              id: true, price: true, percentDiscount: true, isActive: true, deletedAt: true,
              color: { select: { id: true, name: true, code: true, colors: true, type: true } },
              sizes: { select: { size: { select: { id: true, value: true } }, quantity: true } },
            },
          },
        },
      }),
      prisma.product.count({ where: where as any }),
    ]);

    const minPriceVal = Array.isArray(minPrice) ? minPrice[0] : minPrice;
    const maxPriceVal = Array.isArray(maxPrice) ? maxPrice[0] : maxPrice;
    const stockStatusVal = Array.isArray(stockStatus) ? stockStatus[0] : stockStatus;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let result: any[] = products.map((p: any) => {
      const summary = computeVariantSummary(p.variants as VariantForSummary[]);
      return withProductCodeDisplay({ ...p, ...summary });
    });

    if (minPriceVal || maxPriceVal) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      result = result.filter((p: any) => {
        const { min, max } = p.variantSummary.priceRange;
        if (minPriceVal && max < Number(minPriceVal)) return false;
        if (maxPriceVal && min > Number(maxPriceVal)) return false;
        return true;
      });
    }

    if (stockStatusVal) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      result = result.filter((p: any) => p.stockStatus === stockStatusVal);
    }

    paginatedResponse(res, result, buildPagination(page, limit, total));
  } catch (err) { next(err); }
};

export const getDeletedProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: { deletedAt: { not: null } }, skip, take: limit,
        orderBy: { deletedAt: 'desc' },
        include: {
          category: { select: { id: true, name: true } },
          brand: { select: { id: true, name: true } },
        },
      }),
      prisma.product.count({ where: { deletedAt: { not: null } } }),
    ]);

    paginatedResponse(res, products.map((p) => withProductCodeDisplay(p)), buildPagination(page, limit, total));
  } catch (err) { next(err); }
};

const getProductWithVariants = async (where: { id?: string; slug?: string }) => {
  return prisma.product.findFirst({
    where: { ...where, deletedAt: null },
    include: {
      category: { select: { id: true, name: true, slug: true, type: true } },
      brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
      images: { orderBy: { displayOrder: 'asc' } },
      variants: {
        where: { deletedAt: null },
        include: {
          color: true,
          images: { orderBy: { displayOrder: 'asc' } },
          sizes: {
            include: { size: true },
            orderBy: { size: { value: 'asc' } },
          },
        },
      },
    },
  });
};

export const getProductById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const product = await getProductWithVariants({ id: readPathParam(req.params.id, 'product id') });
    if (!product) { errorResponse(res, 'Product not found', 404); return; }
    const summary = computeVariantSummary(product.variants);
    successResponse(res, withProductCodeDisplay({ ...product, ...summary }), 'Product retrieved');
  } catch (err) { next(err); }
};

export const getProductBySlug = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const product = await getProductWithVariants({ slug: readPathParam(req.params.slug, 'slug') });
    if (!product) { errorResponse(res, 'Product not found', 404); return; }
    const summary = computeVariantSummary(product.variants);
    successResponse(res, withProductCodeDisplay({ ...product, ...summary }), 'Product retrieved');
  } catch (err) { next(err); }
};

const productSchema = z.object({
  name: z.string().min(2).max(200),
  description: z.string().min(1),
  categoryId: z.string().regex(/^\d+$/, "ID must be numeric"),
  brandId: z.string().regex(/^\d+$/, "ID must be numeric"),
});

export const createProduct = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = productSchema.parse(req.body);
    const files = req.files as (Express.Multer.File & { path: string; filename: string })[] | undefined;

    const [category, brand] = await Promise.all([
      prisma.category.findFirst({ where: { id: data.categoryId, deletedAt: null } }),
      prisma.brand.findFirst({ where: { id: data.brandId, deletedAt: null } }),
    ]);

    if (!category) { errorResponse(res, 'Category not found', 404); return; }
    if (!brand) { errorResponse(res, 'Brand not found', 404); return; }

    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const slug = await generateUniqueSlug(data.name, 'product');
        const product = await prisma.$transaction(async (tx) => {
          const latestWithCode = await tx.product.findFirst({
            where: { productCode: { not: null } },
            select: { productCode: true },
            orderBy: { productCode: 'desc' },
          });

          const nextProductCode = (latestWithCode?.productCode ?? 0) + 1;
          if (nextProductCode > PRODUCT_CODE_MAX) {
            throw new Error('PRODUCT_CODE_LIMIT_REACHED');
          }

          return tx.product.create({
            data: {
              ...data,
              slug,
              productCode: nextProductCode,
              images: files?.length
                ? {
                    create: files.map((f, i) => ({
                      url: f.path,
                      publicId: f.filename,
                      isMain: i === 0,
                      displayOrder: i,
                    })),
                  }
                : undefined,
            },
            include: { images: true, category: true, brand: true },
          });
        });

        successResponse(res, withProductCodeDisplay(product), 'Product created', 201);
        return;
      } catch (error) {
        if (error instanceof Error && error.message === 'PRODUCT_CODE_LIMIT_REACHED') {
          errorResponse(res, 'Product code limit reached (max 99999)', 500);
          return;
        }
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          continue;
        }
        throw error;
      }
    }

    errorResponse(res, 'Could not generate product code. Please try again.', 500);
  } catch (err) { next(err); }
};

export const updateProduct = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'product id');
    const data = productSchema.partial().parse(req.body);

    const existing = await prisma.product.findFirst({ where: { id, deletedAt: null } });
    if (!existing) { errorResponse(res, 'Product not found', 404); return; }

    let slug = existing.slug;
    if (data.name && data.name !== existing.name) {
      slug = await generateUniqueSlug(data.name, 'product', id);
    }

    const product = await prisma.product.update({
      where: { id },
      data: { ...data, slug },
      include: { images: true, category: true, brand: true },
    });

    successResponse(res, withProductCodeDisplay(product), 'Product updated');
  } catch (err) { next(err); }
};

export const deleteProduct = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'product id');
    const existing = await prisma.product.findFirst({ where: { id, deletedAt: null } });
    if (!existing) { errorResponse(res, 'Product not found', 404); return; }

    await prisma.product.update({ where: { id }, data: { deletedAt: new Date(), deletedById: req.user!.id } });
    successResponse(res, null, 'Product deleted');
  } catch (err) { next(err); }
};

export const restoreProduct = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'product id');
    const existing = await prisma.product.findFirst({ where: { id, deletedAt: { not: null } } });
    if (!existing) { errorResponse(res, 'Product not found in trash', 404); return; }

    const product = await prisma.product.update({ where: { id }, data: { deletedAt: null, deletedById: null } });
    successResponse(res, withProductCodeDisplay(product), 'Product restored');
  } catch (err) { next(err); }
};

export const toggleProductStatus = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'product id');
    const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);

    const existing = await prisma.product.findFirst({ where: { id, deletedAt: null } });
    if (!existing) { errorResponse(res, 'Product not found', 404); return; }

    const product = await prisma.product.update({ where: { id }, data: { isActive } });
    successResponse(res, withProductCodeDisplay(product), `Product ${isActive ? 'activated' : 'deactivated'}`);
  } catch (err) { next(err); }
};

export const refreshProductStockStatus = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'product id');
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: { select: { id: true, name: true, slug: true, type: true } },
        brand: { select: { id: true, name: true, slug: true, logoUrl: true } },
        images: { orderBy: { displayOrder: 'asc' } },
        variants: {
          where: { deletedAt: null },
          include: {
            color: { select: { id: true, name: true, code: true, colors: true, type: true } },
            sizes: { include: { size: true } },
          },
        },
      },
    });

    if (!product) { errorResponse(res, 'Product not found', 404); return; }

    const summary = computeVariantSummary(product.variants);
    successResponse(res, withProductCodeDisplay({ ...product, ...summary }), 'Stock status refreshed');
  } catch (err) { next(err); }
};

export const getProductReviews = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'product id');
    const { page, limit, skip } = getPaginationParams(req);
    const ratingRaw = firstQueryString(req.query.rating);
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
        skip, take: limit,
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          orderItem: { select: { productName: true, image: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.review.count({ where }),
    ]);

    paginatedResponse(res, reviews, buildPagination(page, limit, total));
  } catch (err) { next(err); }
};

export const deleteProductImage = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'product id');
    const imageId = readPathParam(req.params.imageId, 'image id');

    const image = await prisma.productImage.findFirst({ where: { id: imageId, productId: id } });
    if (!image) { errorResponse(res, 'Image not found', 404); return; }

    await cloudinary.uploader.destroy(image.publicId as string).catch(() => {});
    await prisma.productImage.delete({ where: { id: imageId } });

    if (image.isMain) {
      const nextImage = await prisma.productImage.findFirst({ where: { productId: id }, orderBy: { displayOrder: 'asc' } });
      if (nextImage) await prisma.productImage.update({ where: { id: nextImage.id }, data: { isMain: true } });
    }

    successResponse(res, null, 'Image deleted');
  } catch (err) { next(err); }
};
