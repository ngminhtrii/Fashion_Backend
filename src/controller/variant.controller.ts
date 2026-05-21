import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import prisma from "../config/database";
import { cloudinary } from "../config/cloudinary";
import {
  successResponse,
  errorResponse,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { ErrorVi } from "../common/constants/error-messages.vi";
import { SuccessVi } from "../common/constants/success-messages.vi";

/**
 * Lấy danh sách sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getVariants = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);

    const [variants, total] = await Promise.all([
      prisma.variant.findMany({
        where: { deletedAt: null },
        skip,
        take: limit,
        include: {
          color: true,
          product: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { displayOrder: "asc" } },
          sizes: { include: { size: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.variant.count({ where: { deletedAt: null } }),
    ]);

    paginatedResponse(
      res,
      variants,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách sản phẩm đã xóa
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getDeletedVariants = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);

    const [variants, total] = await Promise.all([
      prisma.variant.findMany({
        where: { deletedAt: { not: null } },
        skip,
        take: limit,
        include: { color: true, product: { select: { id: true, name: true } } },
        orderBy: { deletedAt: "desc" },
      }),
      prisma.variant.count({ where: { deletedAt: { not: null } } }),
    ]);

    paginatedResponse(
      res,
      variants,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy thông tin sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getVariantById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const variant = await prisma.variant.findFirst({
      where: {
        id: readPathParam(req.params.id, "variant id"),
        deletedAt: null,
      },
      include: {
        color: true,
        product: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { displayOrder: "asc" } },
        sizes: { include: { size: true }, orderBy: { size: { value: "asc" } } },
      },
    });

    if (!variant) {
      errorResponse(res, ErrorVi.VARIANT_NOT_FOUND, 404);
      return;
    }
    successResponse(res, variant, "Variant retrieved");
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách sản phẩm theo sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getVariantsByProduct = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const variants = await prisma.variant.findMany({
      where: {
        productId: readPathParam(req.params.productId, "product id"),
        deletedAt: null,
      },
      include: {
        color: true,
        images: { orderBy: { displayOrder: "asc" } },
        sizes: { include: { size: true }, orderBy: { size: { value: "asc" } } },
      },
    });

    successResponse(res, variants, "Variants retrieved");
  } catch (err) {
    next(err);
  }
};

/**
 * Schema kích thước sản phẩm
 * @returns z.ZodObject
 */
const variantSizeSchema = z.object({
  sizeId: z.string().min(1),
  quantity: z.number().int().min(0),
  sku: z.string().optional(),
});

/**
 * Schema sản phẩm
 * @returns z.ZodObject
 */
const variantSchema = z.object({
  productId: z.string().min(1),
  colorId: z.string().min(1),
  price: z.number().positive(),
  costPrice: z.number().positive(),
  percentDiscount: z.number().int().min(0).max(100).optional().default(0),
  sizes: z.array(variantSizeSchema).min(1),
});

/**
 * Tạo sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const createVariant = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const data = variantSchema.parse(req.body);

    const [product, color] = await Promise.all([
      prisma.product.findFirst({
        where: { id: data.productId, deletedAt: null },
      }),
      prisma.color.findFirst({ where: { id: data.colorId, deletedAt: null } }),
    ]);

    if (!product) {
      errorResponse(res, ErrorVi.PRODUCT_NOT_FOUND, 404);
      return;
    }
    if (!color) {
      errorResponse(res, ErrorVi.COLOR_NOT_FOUND, 404);
      return;
    }

    const variant = await prisma.variant.create({
      data: {
        productId: data.productId,
        colorId: data.colorId,
        price: data.price,
        costPrice: data.costPrice,
        percentDiscount: data.percentDiscount,
        sizes: {
          create: data.sizes.map((s) => ({
            sizeId: s.sizeId,
            quantity: s.quantity,
            sku: s.sku,
          })),
        },
      },
      include: {
        color: true,
        images: true,
        sizes: { include: { size: true } },
      },
    });

    successResponse(res, variant, "Variant created", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Schema cập nhật sản phẩm
 * @returns z.ZodObject
 */
const updateVariantSchema = z.object({
  colorId: z.string().min(1).optional(),
  price: z.number().positive().optional(),
  costPrice: z.number().positive().optional(),
  percentDiscount: z.number().int().min(0).max(100).optional(),
  sizes: z
    .array(
      z.object({
        id: z.string().min(1).optional(),
        sizeId: z.string().min(1),
        quantity: z.number().int().min(0),
        sku: z.string().optional(),
        isSizeAvailable: z.boolean().optional(),
      }),
    )
    .optional(),
});

/**
 * Cập nhật sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const updateVariant = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "variant id");
    const data = updateVariantSchema.parse(req.body);

    const existing = await prisma.variant.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.VARIANT_NOT_FOUND, 404);
      return;
    }

    const variant = await prisma.$transaction(async (tx) => {
      if (data.sizes) {
        await tx.variantSize.deleteMany({ where: { variantId: id } });
        await tx.variantSize.createMany({
          data: data.sizes.map((s) => ({
            variantId: id,
            sizeId: s.sizeId,
            quantity: s.quantity,
            sku: s.sku,
            isSizeAvailable: s.isSizeAvailable ?? true,
          })),
        });
      }

      return tx.variant.update({
        where: { id },
        data: {
          colorId: data.colorId,
          price: data.price,
          costPrice: data.costPrice,
          percentDiscount: data.percentDiscount,
        },
        include: {
          color: true,
          images: true,
          sizes: { include: { size: true } },
        },
      });
    });

    successResponse(res, variant, "Variant updated");
  } catch (err) {
    next(err);
  }
};

/**
 * Xóa sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const deleteVariant = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "variant id");
    const existing = await prisma.variant.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.VARIANT_NOT_FOUND, 404);
      return;
    }

    await prisma.variant.update({
      where: { id },
      data: { deletedAt: new Date(), deletedById: req.user!.id },
    });
    successResponse(res, null, "Variant deleted");
  } catch (err) {
    next(err);
  }
};

/**
 * Khôi phục sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const restoreVariant = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "variant id");
    const existing = await prisma.variant.findFirst({
      where: { id, deletedAt: { not: null } },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.VARIANT_NOT_FOUND_TRASH, 404);
      return;
    }

    const variant = await prisma.variant.update({
      where: { id },
      data: { deletedAt: null, deletedById: null },
    });
    successResponse(res, variant, "Variant restored");
  } catch (err) {
    next(err);
  }
};

/**
 * Bật/tắt trạng thái sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const toggleVariantStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "variant id");
    const { isActive } = z.object({ isActive: z.boolean() }).parse(req.body);

    const existing = await prisma.variant.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.VARIANT_NOT_FOUND, 404);
      return;
    }

    const variant = await prisma.variant.update({
      where: { id },
      data: { isActive },
    });
    successResponse(
      res,
      variant,
      `Variant ${isActive ? "activated" : "deactivated"}`,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Tải ảnh sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const uploadVariantImages = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "variant id");
    const files = req.files as
      | (Express.Multer.File & { path: string; filename: string })[]
      | undefined;

    if (!files?.length) {
      errorResponse(res, ErrorVi.NO_FILE_UPLOADED, 400);
      return;
    }

    const existing = await prisma.variant.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.VARIANT_NOT_FOUND, 404);
      return;
    }

    const currentMaxOrder = await prisma.variantImage.findFirst({
      where: { variantId: id },
      orderBy: { displayOrder: "desc" },
    });

    const startOrder = (currentMaxOrder?.displayOrder ?? -1) + 1;
    const hasExistingMain = await prisma.variantImage.findFirst({
      where: { variantId: id, isMain: true },
    });

    const images = await prisma.variantImage.createMany({
      data: files.map((f, i) => ({
        variantId: id,
        url: f.path,
        publicId: f.filename,
        isMain: !hasExistingMain && i === 0,
        displayOrder: startOrder + i,
      })),
    });

    const updatedImages = await prisma.variantImage.findMany({
      where: { variantId: id },
      orderBy: { displayOrder: "asc" },
    });

    successResponse(res, updatedImages, "Images uploaded", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Xóa ảnh sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const deleteVariantImage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "variant id");
    const imageId = readPathParam(req.params.imageId, "image id");

    const image = await prisma.variantImage.findFirst({
      where: { id: imageId, variantId: id },
    });
    if (!image) {
      errorResponse(res, ErrorVi.IMAGE_NOT_FOUND, 404);
      return;
    }

    await cloudinary.uploader.destroy(image.publicId).catch(() => {});
    await prisma.variantImage.delete({ where: { id: imageId } });

    if (image.isMain) {
      const next = await prisma.variantImage.findFirst({
        where: { variantId: id },
        orderBy: { displayOrder: "asc" },
      });
      if (next)
        await prisma.variantImage.update({
          where: { id: next.id },
          data: { isMain: true },
        });
    }

    successResponse(res, null, "Image deleted");
  } catch (err) {
    next(err);
  }
};

/**
 * Cập nhật ảnh chính sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const setVariantMainImage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "variant id");
    const imageId = readPathParam(req.params.imageId, "image id");

    const existing = await prisma.variant.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.VARIANT_NOT_FOUND, 404);
      return;
    }

    const image = await prisma.variantImage.findFirst({
      where: { id: imageId, variantId: id },
    });
    if (!image) {
      errorResponse(res, ErrorVi.IMAGE_NOT_FOUND, 404);
      return;
    }

    await prisma.$transaction([
      prisma.variantImage.updateMany({
        where: { variantId: id, isMain: true },
        data: { isMain: false },
      }),
      prisma.variantImage.update({
        where: { id: imageId },
        data: { isMain: true },
      }),
    ]);

    const updatedImages = await prisma.variantImage.findMany({
      where: { variantId: id },
      orderBy: { displayOrder: "asc" },
    });

    successResponse(res, updatedImages, "Main image updated");
  } catch (err) {
    next(err);
  }
};

/**
 * Sắp xếp lại ảnh sản phẩm
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const reorderVariantImages = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "variant id");

    const existing = await prisma.variant.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.VARIANT_NOT_FOUND, 404);
      return;
    }

    const rawOrders = Array.isArray(req.body)
      ? req.body
      : Array.isArray(req.body?.imageOrders)
        ? req.body.imageOrders
        : [];

    const imageOrders = rawOrders
      .map((item: { _id?: string; id?: string; displayOrder?: number }) => ({
        id: item._id || item.id || "",
        displayOrder: Number(item.displayOrder),
      }))
      .filter(
        (item: { id: string; displayOrder: number }) =>
          item.id && Number.isFinite(item.displayOrder),
      );

    if (!imageOrders.length) {
      errorResponse(res, ErrorVi.IMAGE_ORDERS_REQUIRED, 400);
      return;
    }

    await prisma.$transaction(
      imageOrders.map((item: { id: string; displayOrder: number }) =>
        prisma.variantImage.updateMany({
          where: { id: item.id, variantId: id },
          data: { displayOrder: item.displayOrder },
        }),
      ),
    );

    const updatedImages = await prisma.variantImage.findMany({
      where: { variantId: id },
      orderBy: { displayOrder: "asc" },
    });

    successResponse(res, updatedImages, "Image order updated");
  } catch (err) {
    next(err);
  }
};
