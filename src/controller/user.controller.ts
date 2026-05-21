import { Response, NextFunction } from "express";
import { z } from "zod";
import prisma from "../config/database";
import {
  successResponse,
  errorResponse,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { readPathParam } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { isAdminRole } from "../common/constants/auth.constants";
import { ErrorVi } from "../common/constants/error-messages.vi";
import { SuccessVi } from "../common/constants/success-messages.vi";

/**
 * Lấy thông tin người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
        isActive: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      errorResponse(res, ErrorVi.USER_NOT_FOUND, 404);
      return;
    }
    successResponse(res, user, "Profile retrieved");
  } catch (err) {
    next(err);
  }
};

/**
 * Cập nhật thông tin người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(20).optional(),
});

export const updateProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const data = updateProfileSchema.parse(req.body);

    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatarUrl: true,
        updatedAt: true,
      },
    });

    successResponse(res, user, "Profile updated");
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách địa chỉ người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getAddresses = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    successResponse(res, addresses, "Addresses retrieved");
  } catch (err) {
    next(err);
  }
};

/**
 * Schema địa chỉ người dùng
 * @returns z.ZodObject
 */
const addressSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().min(9).max(20),
  province: z.string().min(1),
  district: z.string().min(1),
  ward: z.string().min(1),
  detail: z.string().min(1),
  isDefault: z.boolean().optional().default(false),
});

/**
 * Tạo địa chỉ người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const createAddress = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const data = addressSchema.parse(req.body);
    const userId = req.user!.id;

    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    const existingCount = await prisma.address.count({ where: { userId } });
    if (existingCount === 0) data.isDefault = true;

    const address = await prisma.address.create({ data: { ...data, userId } });
    successResponse(res, address, "Address created", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Cập nhật địa chỉ người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const updateAddress = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "address id");
    const data = addressSchema.partial().parse(req.body);
    const userId = req.user!.id;

    const existing = await prisma.address.findFirst({ where: { id, userId } });
    if (!existing) {
      errorResponse(res, ErrorVi.ADDRESS_NOT_FOUND, 404);
      return;
    }

    if (data.isDefault) {
      await prisma.address.updateMany({
        where: { userId },
        data: { isDefault: false },
      });
    }

    const address = await prisma.address.update({ where: { id }, data });
    successResponse(res, address, "Address updated");
  } catch (err) {
    next(err);
  }
};

/**
 * Xóa địa chỉ người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const deleteAddress = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "address id");
    const userId = req.user!.id;

    const existing = await prisma.address.findFirst({ where: { id, userId } });
    if (!existing) {
      errorResponse(res, ErrorVi.ADDRESS_NOT_FOUND, 404);
      return;
    }

    await prisma.address.delete({ where: { id } });

    if (existing.isDefault) {
      const nextAddress = await prisma.address.findFirst({
        where: { userId },
        orderBy: { createdAt: "desc" },
      });
      if (nextAddress)
        await prisma.address.update({
          where: { id: nextAddress.id },
          data: { isDefault: true },
        });
    }

    successResponse(res, null, "Address deleted");
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách yêu thích người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getWishlist = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const wishlists = await prisma.wishlist.findMany({
      where: { userId: req.user!.id },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            rating: true,
            numReviews: true,
            images: { where: { isMain: true }, take: 1 },
            variants: {
              where: { isActive: true, deletedAt: null },
              select: {
                id: true,
                price: true,
                percentDiscount: true,
                color: {
                  select: {
                    id: true,
                    name: true,
                    code: true,
                    colors: true,
                    type: true,
                  },
                },
              },
            },
          },
        },
        variant: {
          select: {
            id: true,
            price: true,
            percentDiscount: true,
            color: {
              select: {
                id: true,
                name: true,
                code: true,
                colors: true,
                type: true,
              },
            },
            images: { where: { isMain: true }, take: 1 },
          },
        },
      },
      orderBy: { addedAt: "desc" },
    });

    successResponse(res, wishlists, "Wishlist retrieved");
  } catch (err) {
    next(err);
  }
};

/**
 * Schema yêu thích người dùng
 * @returns z.ZodObject
 */
const wishlistSchema = z.object({
  productId: z.string().min(1),
  variantId: z.string().min(1).optional(),
});

/**
 * Thêm sản phẩm vào yêu thích
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const addToWishlist = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { productId, variantId } = wishlistSchema.parse(req.body);
    const userId = req.user!.id;

    const product = await prisma.product.findFirst({
      where: { id: productId, deletedAt: null },
    });
    if (!product) {
      errorResponse(res, ErrorVi.PRODUCT_NOT_FOUND, 404);
      return;
    }

    const existing = await prisma.wishlist.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    if (existing) {
      errorResponse(res, ErrorVi.WISHLIST_EXISTS, 409);
      return;
    }

    const item = await prisma.wishlist.create({
      data: { userId, productId, variantId },
    });
    successResponse(res, item, "Added to wishlist", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Xóa sản phẩm khỏi yêu thích
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const removeFromWishlist = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "wishlist item id");

    const item = await prisma.wishlist.findFirst({
      where: { id, userId: req.user!.id },
    });
    if (!item) {
      errorResponse(res, ErrorVi.WISHLIST_ITEM_NOT_FOUND, 404);
      return;
    }

    await prisma.wishlist.delete({ where: { id } });
    successResponse(res, null, "Removed from wishlist");
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách đánh giá của người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getMyReviews = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(String(req.query.page ?? "1"), 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(String(req.query.limit ?? "10"), 10) || 10),
    );
    const skip = (page - 1) * limit;

    const where = { userId: req.user!.id, deletedAt: null };

    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, avatarUrl: true } },
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              images: {
                orderBy: [{ isMain: "desc" }, { displayOrder: "asc" }],
                take: 1,
              },
            },
          },
          orderItem: { select: { id: true, productName: true, image: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);

    paginatedResponse(
      res,
      reviews,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Schema đánh giá người dùng
 * @returns z.ZodObject
 */
const createReviewSchema = z.object({
  orderItemId: z.string().min(1),
  orderId: z.string().min(1).optional(),
  rating: z.coerce.number().int().min(1).max(5),
  content: z.string().min(10).max(2000),
});

/**
 * Tạo đánh giá người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const createReview = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { orderItemId, rating, content } = createReviewSchema.parse(req.body);
    const userId = req.user!.id;

    const orderItem = await prisma.orderItem.findFirst({
      where: { id: orderItemId, order: { userId, status: "completed" } },
      include: { variant: { select: { productId: true } } },
    });
    if (!orderItem) {
      errorResponse(res, ErrorVi.REVIEW_ORDER_ITEM_INVALID, 400);
      return;
    }

    const productId = orderItem.variant.productId;

    const existing = await prisma.review.findUnique({ where: { orderItemId } });
    if (existing) {
      errorResponse(res, ErrorVi.REVIEW_ALREADY_EXISTS, 409);
      return;
    }

    const review = await prisma.$transaction(async (tx: any) => {
      const newReview = await tx.review.create({
        data: { userId, productId, orderItemId, rating, content },
      });

      const stats = await tx.review.aggregate({
        where: { productId, deletedAt: null, isActive: true },
        _avg: { rating: true },
        _count: { rating: true },
      });

      await tx.product.update({
        where: { id: productId },
        data: {
          rating: stats._avg.rating || 0,
          numReviews: stats._count.rating,
        },
      });

      return newReview;
    });

    successResponse(res, review, "Review created", 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Schema cập nhật đánh giá người dùng
 * @returns z.ZodObject
 */
const updateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  content: z.string().min(10).max(2000).optional(),
});

/**
 * Cập nhật đánh giá người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const updateReview = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "review id");
    const data = updateReviewSchema.parse(req.body);

    const review = await prisma.review.findFirst({
      where: { id, userId: req.user!.id, deletedAt: null },
    });
    if (!review) {
      errorResponse(res, ErrorVi.REVIEW_NOT_FOUND, 404);
      return;
    }

    const updated = await prisma.$transaction(async (tx: any) => {
      const updatedReview = await tx.review.update({ where: { id }, data });

      if (data.rating) {
        const stats = await tx.review.aggregate({
          where: {
            productId: review.productId,
            deletedAt: null,
            isActive: true,
          },
          _avg: { rating: true },
          _count: { rating: true },
        });
        await tx.product.update({
          where: { id: review.productId },
          data: {
            rating: stats._avg.rating || 0,
            numReviews: stats._count.rating,
          },
        });
      }

      return updatedReview;
    });

    successResponse(res, updated, "Review updated");
  } catch (err) {
    next(err);
  }
};

/**
 * Xóa đánh giá người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const deleteReview = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "review id");
    const userId = req.user!.id;

    const review = await prisma.review.findFirst({
      where: { id, userId, deletedAt: null },
    });
    if (!review) {
      errorResponse(res, ErrorVi.REVIEW_NOT_FOUND, 404);
      return;
    }

    await prisma.$transaction(async (tx: any) => {
      await tx.review.update({
        where: { id },
        data: { deletedAt: new Date(), deletedById: userId },
      });

      const stats = await tx.review.aggregate({
        where: { productId: review.productId, deletedAt: null, isActive: true },
        _avg: { rating: true },
        _count: { rating: true },
      });
      await tx.product.update({
        where: { id: review.productId },
        data: {
          rating: stats._avg.rating || 0,
          numReviews: stats._count.rating,
        },
      });
    });

    successResponse(res, null, "Review deleted");
  } catch (err) {
    next(err);
  }
};

/**
 * Thêm/xoá like đánh giá người dùng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const toggleLikeReview = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, "review id");
    const userId = req.user!.id;

    const review = await prisma.review.findFirst({
      where: { id, deletedAt: null, isActive: true },
    });
    if (!review) {
      errorResponse(res, ErrorVi.REVIEW_NOT_FOUND, 404);
      return;
    }

    const existing = await prisma.reviewLike.findUnique({
      where: { reviewId_userId: { reviewId: id, userId } },
    });

    if (existing) {
      await prisma.$transaction([
        prisma.reviewLike.delete({
          where: { reviewId_userId: { reviewId: id, userId } },
        }),
        prisma.review.update({
          where: { id },
          data: { numberOfLikes: { decrement: 1 } },
        }),
      ]);
      successResponse(res, { liked: false }, "Like removed");
    } else {
      await prisma.$transaction([
        prisma.reviewLike.create({ data: { reviewId: id, userId } }),
        prisma.review.update({
          where: { id },
          data: { numberOfLikes: { increment: 1 } },
        }),
      ]);
      successResponse(res, { liked: true }, "Review liked");
    }
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách sản phẩm có thể đánh giá
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getReviewableProducts = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = req.user!.id;

    const deliveredItems = await prisma.orderItem.findMany({
      where: {
        order: {
          userId,
          status: "completed",
          paymentStatus: "paid",
          deliveredAt: { not: null },
        },
        review: null,
      },
      include: {
        order: { select: { id: true, code: true, deliveredAt: true } },
        variant: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                images: {
                  orderBy: [{ isMain: "desc" }, { displayOrder: "asc" }],
                  take: 1,
                },
              },
            },
            color: { select: { id: true, name: true, code: true } },
          },
        },
        size: { select: { id: true, value: true, description: true } },
      },
      orderBy: { order: { deliveredAt: "desc" } },
    });

    successResponse(res, deliveredItems, "Reviewable products retrieved");
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách người dùng quản trị viên
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getAdminUsers = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        userCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        isVerified: true,
        blockedAt: true,
        avatarUrl: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const normalizedUsers = users.map((user) => ({
      id: user.id,
      user_code: user.userCode,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      is_active: user.isActive,
      is_verified: user.isVerified,
      blocked_at: user.blockedAt,
      avatar_url: user.avatarUrl,
      user_code_display: user.userCode
        ? String(user.userCode).padStart(5, "0")
        : null,
      user_id: user.userCode
        ? `USR${String(user.userCode).padStart(5, "0")}`
        : null,
    }));

    res.status(200).json({
      success: true,
      message: "Users retrieved",
      users: normalizedUsers,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy thông tin người dùng quản trị viên
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getAdminUserById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = readPathParam(req.params.id, "user id");
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        userCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        isVerified: true,
        blockedAt: true,
        avatarUrl: true,
      },
    });

    if (!user) {
      errorResponse(res, ErrorVi.USER_NOT_FOUND, 404);
      return;
    }
    res.status(200).json({
      success: true,
      message: "User retrieved",
      user: {
        id: user.id,
        user_code: user.userCode,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        is_active: user.isActive,
        is_verified: user.isVerified,
        blocked_at: user.blockedAt,
        avatar_url: user.avatarUrl,
        user_code_display: user.userCode
          ? String(user.userCode).padStart(5, "0")
          : null,
        user_id: user.userCode
          ? `USR${String(user.userCode).padStart(5, "0")}`
          : null,
      },
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy danh sách phiên đăng nhập quản trị viên
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getAdminSessions = async (
  _req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const sessions = await prisma.session.findMany({
      where: { isActive: true },
      select: {
        id: true,
        userId: true,
        userAgent: true,
        ip: true,
        browserName: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const normalizedSessions = sessions.map((session) => ({
      session_id: session.id,
      user: session.userId,
      user_agent: session.userAgent || "Unknown",
      ip: session.ip || "Unknown",
      created_at: session.createdAt,
      device: {
        browser: {
          name: session.browserName || "Unknown",
        },
      },
    }));

    res.status(200).json({
      success: true,
      message: "Sessions retrieved",
      sessions: normalizedSessions,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Schema khóa/mở khóa người dùng
 * @returns z.ZodObject
 */
const blockUserSchema = z.object({
  is_block: z.boolean(),
});

/**
 * Khóa/mở khóa người dùng quản trị viên
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const blockAdminUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = readPathParam(req.params.id, "user id");
    const { is_block } = blockUserSchema.parse(req.body);

    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.USER_NOT_FOUND, 404);
      return;
    }
    if (isAdminRole(existing.role)) {
      errorResponse(res, "Không thể khóa tài khoản quản trị viên", 400);
      return;
    }

    await prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          isActive: !is_block,
          blockedAt: is_block ? new Date() : null,
        },
      }),
      ...(is_block
        ? [
            prisma.session.updateMany({
              where: { userId },
              data: { isActive: false },
            }),
          ]
        : []),
    ]);

    successResponse(
      res,
      null,
      is_block ? "User blocked successfully" : "User unblocked successfully",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Đăng xuất người dùng quản trị viên
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const logoutAdminUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = readPathParam(req.params.id, "user id");
    const existing = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    if (!existing) {
      errorResponse(res, ErrorVi.USER_NOT_FOUND, 404);
      return;
    }

    await prisma.session.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });

    successResponse(res, null, "User sessions logged out");
  } catch (err) {
    next(err);
  }
};
