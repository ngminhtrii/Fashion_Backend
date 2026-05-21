import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

const profileSelect = {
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
} satisfies Prisma.UserSelect;

const profileUpdateSelect = {
  id: true,
  name: true,
  email: true,
  phone: true,
  avatarUrl: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

const adminUserSelect = {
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
} satisfies Prisma.UserSelect;

const wishlistInclude = {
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
} satisfies Prisma.WishlistInclude;

const myReviewInclude = {
  user: { select: { id: true, name: true, avatarUrl: true } },
  product: {
    select: {
      id: true,
      name: true,
      slug: true,
      images: {
        orderBy: [
          { isMain: "desc" as const },
          { displayOrder: "asc" as const },
        ],
        take: 1,
      },
    },
  },
  orderItem: { select: { id: true, productName: true, image: true } },
} satisfies Prisma.ReviewInclude;

export const userRepository = {
  /**
   * Tìm người dùng theo ID
   * @param id ID người dùng
   * @returns Promise<User | null>
   */
  findAuthContext(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        isVerified: true,
      },
    });
  },

  /**
   * Tìm người dùng theo ID
   * @param id ID người dùng
   * @returns Promise<User | null>
   */
  findProfile(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: profileSelect,
    });
  },

  /**
   * Cập nhật người dùng
   * @param id ID người dùng
   * @param data Data
   * @returns Promise<User>
   */
  updateProfile(id: string, data: Prisma.UserUpdateInput) {
    return prisma.user.update({
      where: { id },
      data,
      select: profileUpdateSelect,
    });
  },

  /**
   * Lấy danh sách địa chỉ
   * @param userId ID người dùng
   * @returns Promise<Address[]>
   */
  listAddresses(userId: string) {
    return prisma.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
  },

  /**
   * Xóa địa chỉ mặc định
   * @param userId ID người dùng
   * @returns Promise<void>
   */
  clearDefaultAddresses(userId: string) {
    return prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });
  },

  /**
   * Đếm số lượng địa chỉ
   * @param userId ID người dùng
   * @returns Promise<number>
   */
  countAddresses(userId: string) {
    return prisma.address.count({ where: { userId } });
  },

  /**
   * Tìm địa chỉ theo ID
   * @param id ID địa chỉ
   * @param userId ID người dùng
   * @returns Promise<Address | null>
   */
  findAddressById(id: string, userId: string) {
    return prisma.address.findFirst({ where: { id, userId } });
  },

  /**
   * Tạo địa chỉ
   * @param data Data
   * @returns Promise<Address>
   */
  createAddress(data: Prisma.AddressUncheckedCreateInput) {
    return prisma.address.create({ data });
  },

  /**
   * Cập nhật địa chỉ
   * @param id ID địa chỉ
   * @param data Data
   * @returns Promise<Address>
   */
  updateAddress(id: string, data: Prisma.AddressUpdateInput) {
    return prisma.address.update({ where: { id }, data });
  },

  /**
   * Xóa địa chỉ
   * @param id ID địa chỉ
   * @returns Promise<void>
   */
  deleteAddress(id: string) {
    return prisma.address.delete({ where: { id } });
  },

  /**
   * Tìm địa chỉ mới nhất
   * @param userId ID người dùng
   * @returns Promise<Address | null>
   */
  findLatestAddress(userId: string) {
    return prisma.address.findFirst({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  },

  /**
   * Lấy danh sách yêu thích
   * @param userId ID người dùng
   * @returns Promise<Wishlist[]>
   */
  listWishlist(userId: string) {
    return prisma.wishlist.findMany({
      where: { userId },
      include: wishlistInclude,
      orderBy: { addedAt: "desc" },
    });
  },

  /**
   * Tìm sản phẩm hoạt động
   * @param id ID sản phẩm
   * @returns Promise<Product | null>
   */
  findActiveProduct(id: string) {
    return prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
  },

  /**
   * Tìm yêu thích theo người dùng và sản phẩm
   * @param userId ID người dùng
   * @param productId ID sản phẩm
   * @returns Promise<Wishlist | null>
   */
  findWishlistByUserProduct(userId: string, productId: string) {
    return prisma.wishlist.findUnique({
      where: { userId_productId: { userId, productId } },
    });
  },

  /**
   * Tạo yêu thích
   * @param data Data
   * @returns Promise<Wishlist>
   */
  createWishlistItem(data: Prisma.WishlistUncheckedCreateInput) {
    return prisma.wishlist.create({ data });
  },

  /**
   * Tìm yêu thích theo ID
   * @param id ID yêu thích
   * @param userId ID người dùng
   * @returns Promise<Wishlist | null>
   */
  findWishlistItem(id: string, userId: string) {
    return prisma.wishlist.findFirst({ where: { id, userId } });
  },

  /**
   * Xóa yêu thích
   * @param id ID yêu thích
   * @returns Promise<void>
   */
  deleteWishlistItem(id: string) {
    return prisma.wishlist.delete({ where: { id } });
  },

  /**
   * Lấy danh sách đánh giá của tôi
   * @param where Where
   * @param skip Skip
   * @param limit Limit
   * @returns Promise<{ data: Review[]; total: number }>
   */
  listMyReviews(where: Prisma.ReviewWhereInput, skip: number, limit: number) {
    return Promise.all([
      prisma.review.findMany({
        where,
        include: myReviewInclude,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.review.count({ where }),
    ]);
  },

  /**
   * Tìm đơn hàng hoàn thành
   * @param orderItemId ID đơn hàng
   * @param userId ID người dùng
   * @returns Promise<OrderItem | null>
   */
  findCompletedOrderItem(orderItemId: string, userId: string) {
    return prisma.orderItem.findFirst({
      where: { id: orderItemId, order: { userId, status: "completed" } },
      include: { variant: { select: { productId: true } } },
    });
  },

  /**
   * Tìm đánh giá theo ID đơn hàng
   * @param orderItemId ID đơn hàng
   * @returns Promise<Review | null>
   */
  findReviewByOrderItemId(orderItemId: string) {
    return prisma.review.findUnique({ where: { orderItemId } });
  },

  /**
   * Tìm đánh giá theo ID và ID người dùng
   * @param id ID đánh giá
   * @param userId ID người dùng
   * @returns Promise<Review | null>
   */
  findUserReview(id: string, userId: string) {
    return prisma.review.findFirst({
      where: { id, userId, deletedAt: null },
    });
  },

  /**
   * Tìm đánh giá hoạt động
   * @param id ID đánh giá
   * @returns Promise<Review | null>
   */
  findActiveReview(id: string) {
    return prisma.review.findFirst({
      where: { id, deletedAt: null, isActive: true },
    });
  },

  /**
   * Tìm đánh giá thích theo ID đánh giá và ID người dùng
   * @param reviewId ID đánh giá
   * @param userId ID người dùng
   * @returns Promise<ReviewLike | null>
   */
  findReviewLike(reviewId: string, userId: string) {
    return prisma.reviewLike.findUnique({
      where: { reviewId_userId: { reviewId, userId } },
    });
  },

  /**
   * Lấy danh sách đơn hàng có thể đánh giá
   * @param userId ID người dùng
   * @returns Promise<OrderItem[]>
   */
  listReviewableOrderItems(userId: string) {
    return prisma.orderItem.findMany({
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
                  orderBy: [
                    { isMain: "desc" as const },
                    { displayOrder: "asc" as const },
                  ],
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
  },

  /**
   * Chạy transaction
   * @param fn Function
   * @returns Promise<T>
   */
  runTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(fn);
  },

  /**
   * Tạo đánh giá và cập nhật thống kê sản phẩm
   * @param tx Transaction client
   * @param data Data
   * @param productId ID sản phẩm
   * @returns Promise<Review>
   */
  createReviewWithProductStats(
    tx: Prisma.TransactionClient,
    data: Prisma.ReviewUncheckedCreateInput,
    productId: string,
  ) {
    return tx.review.create({ data }).then(async (newReview) => {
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
  },

  /**
   * Cập nhật đánh giá và cập nhật thống kê sản phẩm
   * @param tx Transaction client
   * @param id ID đánh giá
   * @param data Data
   * @param productId ID sản phẩm
   * @param recalcRating Cập nhật thống kê sản phẩm
   * @returns Promise<Review>
   */
  updateReviewWithProductStats(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.ReviewUpdateInput,
    productId: string,
    recalcRating: boolean,
  ) {
    return tx.review.update({ where: { id }, data }).then(async (updated) => {
      if (recalcRating) {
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
      }
      return updated;
    });
  },

  /**
   * Xóa đánh giá và cập nhật thống kê sản phẩm
   * @param tx Transaction client
   * @param id ID đánh giá
   * @param productId ID sản phẩm
   * @param deletedById ID người xóa
   * @returns Promise<void>
   */
  softDeleteReviewWithProductStats(
    tx: Prisma.TransactionClient,
    id: string,
    productId: string,
    deletedById: string,
  ) {
    return tx.review
      .update({
        where: { id },
        data: { deletedAt: new Date(), deletedById },
      })
      .then(async () => {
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
      });
  },

  /**
   * Xóa đánh giá thích
   * @param reviewId ID đánh giá
   * @param userId ID người dùng
   * @returns Promise<void>
   */
  removeReviewLike(reviewId: string, userId: string) {
    return prisma.$transaction([
      prisma.reviewLike.delete({
        where: { reviewId_userId: { reviewId, userId } },
      }),
      prisma.review.update({
        where: { id: reviewId },
        data: { numberOfLikes: { decrement: 1 } },
      }),
    ]);
  },

  /**
   * Thêm đánh giá thích
   * @param reviewId ID đánh giá
   * @param userId ID người dùng
   * @returns Promise<void>
   */
  addReviewLike(reviewId: string, userId: string) {
    return prisma.$transaction([
      prisma.reviewLike.create({ data: { reviewId, userId } }),
      prisma.review.update({
        where: { id: reviewId },
        data: { numberOfLikes: { increment: 1 } },
      }),
    ]);
  },

  /**
   * Lấy danh sách người dùng (admin)
   * @returns Promise<User[]>
   */
  listAdminUsers() {
    return prisma.user.findMany({
      select: adminUserSelect,
      orderBy: { createdAt: "desc" },
    });
  },

  /**
   * Tìm người dùng (admin)
   * @param id ID người dùng
   * @returns Promise<User | null>
   */
  findAdminUser(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: adminUserSelect,
    });
  },

  /**
   * Tìm vai trò người dùng
   * @param id ID người dùng
   * @returns Promise<User | null>
   */
  findUserRole(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, role: true },
    });
  },

  /**
   * Lấy danh sách phiên đăng nhập
   * @returns Promise<Session[]>
   */
  listActiveSessions() {
    return prisma.session.findMany({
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
  },

  /**
   * Khóa / mở khóa người dùng
   * @param userId ID người dùng
   * @param isBlock Khóa
   * @returns Promise<void>
   */
  blockUser(userId: string, isBlock: boolean) {
    return prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          isActive: !isBlock,
          blockedAt: isBlock ? new Date() : null,
        },
      }),
      ...(isBlock
        ? [
            prisma.session.updateMany({
              where: { userId },
              data: { isActive: false },
            }),
          ]
        : []),
    ]);
  },

  /**
   * Đăng xuất tất cả phiên của người dùng
   * @param userId ID người dùng
   * @returns Promise<void>
   */
  logoutUserSessions(userId: string) {
    return prisma.session.updateMany({
      where: { userId, isActive: true },
      data: { isActive: false },
    });
  },
};
