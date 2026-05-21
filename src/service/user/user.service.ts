import { AppError } from "../../exceptions/app-error";
import { ErrorVi } from "../../common/constants/error-messages.vi";
import { SuccessVi } from "../../common/constants/success-messages.vi";
import { isAdminRole } from "../../common/constants/auth.constants";
import {
  toAdminSessionDto,
  toAdminUserDto,
} from "../../mapper/user-admin.mapper";
import { userRepository } from "../../repository/user.repository";
import type {
  AddressInput,
  AddressUpdateInput,
  CreateReviewInput,
  UpdateProfileInput,
  UpdateReviewInput,
  WishlistInput,
} from "../../dto/user/user.schemas";

export const userService = {
  /**
   * Lấy thông tin người dùng
   * @param userId ID người dùng
   * @returns Promise<{ data: User; message: string }>
   */
  async getProfile(userId: string) {
    const user = await userRepository.findProfile(userId);
    if (!user) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);
    return { data: user, message: SuccessVi.PROFILE_RETRIEVED };
  },

  /**
   * Cập nhật thông tin người dùng
   * @param userId ID người dùng
   * @param input Input
   * @returns Promise<{ data: User; message: string }>
   */
  async updateProfile(userId: string, input: UpdateProfileInput) {
    const user = await userRepository.updateProfile(userId, input);
    return { data: user, message: SuccessVi.PROFILE_UPDATED };
  },

  /**
   * Lấy danh sách địa chỉ
   * @param userId ID người dùng
   * @returns Promise<{ data: Address[]; message: string }>
   */
  async getAddresses(userId: string) {
    const data = await userRepository.listAddresses(userId);
    return { data, message: SuccessVi.ADDRESSES_RETRIEVED };
  },

  /**
   * Tạo địa chỉ
   * @param userId ID người dùng
   * @param input Input
   * @returns Promise<{ data: Address; message: string; statusCode: number }>
   */
  async createAddress(userId: string, input: AddressInput) {
    const data = { ...input };
    if (data.isDefault) {
      await userRepository.clearDefaultAddresses(userId);
    }
    const existingCount = await userRepository.countAddresses(userId);
    if (existingCount === 0) data.isDefault = true;

    const address = await userRepository.createAddress({
      ...data,
      userId,
    });
    return {
      data: address,
      message: SuccessVi.ADDRESS_CREATED,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật địa chỉ
   * @param userId ID người dùng
   * @param addressId ID địa chỉ
   * @param input Input
   * @returns Promise<{ data: Address; message: string }>
   */
  async updateAddress(
    userId: string,
    addressId: string,
    input: AddressUpdateInput,
  ) {
    const existing = await userRepository.findAddressById(addressId, userId);
    if (!existing) throw new AppError(ErrorVi.ADDRESS_NOT_FOUND, 404);

    if (input.isDefault) {
      await userRepository.clearDefaultAddresses(userId);
    }

    const address = await userRepository.updateAddress(addressId, input);
    return { data: address, message: SuccessVi.ADDRESS_UPDATED };
  },

  /**
   * Xóa địa chỉ
   * @param userId ID người dùng
   * @param addressId ID địa chỉ
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteAddress(userId: string, addressId: string) {
    const existing = await userRepository.findAddressById(addressId, userId);
    if (!existing) throw new AppError(ErrorVi.ADDRESS_NOT_FOUND, 404);

    await userRepository.deleteAddress(addressId);

    if (existing.isDefault) {
      const nextAddress = await userRepository.findLatestAddress(userId);
      if (nextAddress) {
        await userRepository.updateAddress(nextAddress.id, {
          isDefault: true,
        });
      }
    }

    return { data: null, message: SuccessVi.ADDRESS_DELETED };
  },

  /**
   * Lấy danh sách yêu thích
   * @param userId ID người dùng
   * @returns Promise<{ data: Wishlist[]; message: string }>
   */
  async getWishlist(userId: string) {
    const data = await userRepository.listWishlist(userId);
    return { data, message: SuccessVi.WISHLIST_RETRIEVED };
  },

  /**
   * Thêm vào yêu thích
   * @param userId ID người dùng
   * @param input Input
   * @returns Promise<{ data: Wishlist; message: string; statusCode: number }>
   */
  async addToWishlist(userId: string, input: WishlistInput) {
    const product = await userRepository.findActiveProduct(input.productId);
    if (!product) throw new AppError(ErrorVi.PRODUCT_NOT_FOUND, 404);

    const existing = await userRepository.findWishlistByUserProduct(
      userId,
      input.productId,
    );
    if (existing) throw new AppError(ErrorVi.WISHLIST_EXISTS, 409);

    const item = await userRepository.createWishlistItem({
      userId,
      productId: input.productId,
      variantId: input.variantId,
    });

    return {
      data: item,
      message: SuccessVi.WISHLIST_ITEM_ADDED,
      statusCode: 201,
    };
  },

  /**
   * Xóa khỏi yêu thích
   * @param userId ID người dùng
   * @param wishlistItemId ID yêu thích
   * @returns Promise<{ data: null; message: string }>
   */
  async removeFromWishlist(userId: string, wishlistItemId: string) {
    const item = await userRepository.findWishlistItem(wishlistItemId, userId);
    if (!item) throw new AppError(ErrorVi.WISHLIST_ITEM_NOT_FOUND, 404);

    await userRepository.deleteWishlistItem(wishlistItemId);
    return { data: null, message: SuccessVi.WISHLIST_ITEM_REMOVED };
  },

  /**
   * Lấy danh sách đánh giá của tôi
   * @param userId ID người dùng
   * @param pagination Pagination
   * @returns Promise<{ data: Review[]; total: number; message: string }>
   */
  async getMyReviews(
    userId: string,
    pagination: { page: number; limit: number },
  ) {
    const page = Math.max(1, pagination.page);
    const limit = Math.min(50, Math.max(1, pagination.limit));
    const skip = (page - 1) * limit;
    const where = { userId, deletedAt: null };
    const [reviews, total] = await userRepository.listMyReviews(
      where,
      skip,
      limit,
    );
    return { data: reviews, total, message: SuccessVi.LIST_RETRIEVED };
  },

  /**
   * Tạo đánh giá
   * @param userId ID người dùng
   * @param input Input
   * @returns Promise<{ data: Review; message: string; statusCode: number }>
   */
  async createReview(userId: string, input: CreateReviewInput) {
    const orderItem = await userRepository.findCompletedOrderItem(
      input.orderItemId,
      userId,
    );
    if (!orderItem) {
      throw new AppError(ErrorVi.REVIEW_ORDER_ITEM_INVALID, 400);
    }

    const productId = orderItem.variant.productId;
    const existing = await userRepository.findReviewByOrderItemId(
      input.orderItemId,
    );
    if (existing) throw new AppError(ErrorVi.REVIEW_ALREADY_EXISTS, 409);

    const review = await userRepository.runTransaction((tx) =>
      userRepository.createReviewWithProductStats(
        tx,
        {
          userId,
          productId,
          orderItemId: input.orderItemId,
          rating: input.rating,
          content: input.content,
        },
        productId,
      ),
    );

    return {
      data: review,
      message: SuccessVi.USER_REVIEW_CREATED,
      statusCode: 201,
    };
  },

  /**
   * Cập nhật đánh giá
   * @param userId ID người dùng
   * @param reviewId ID đánh giá
   * @param input Input
   * @returns Promise<{ data: Review; message: string }>
   */
  async updateReview(
    userId: string,
    reviewId: string,
    input: UpdateReviewInput,
  ) {
    const review = await userRepository.findUserReview(reviewId, userId);
    if (!review) throw new AppError(ErrorVi.REVIEW_NOT_FOUND, 404);

    const updated = await userRepository.runTransaction((tx) =>
      userRepository.updateReviewWithProductStats(
        tx,
        reviewId,
        input,
        review.productId,
        input.rating !== undefined,
      ),
    );

    return { data: updated, message: SuccessVi.USER_REVIEW_UPDATED };
  },

  /**
   * Xóa đánh giá
   * @param userId ID người dùng
   * @param reviewId ID đánh giá
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteReview(userId: string, reviewId: string) {
    const review = await userRepository.findUserReview(reviewId, userId);
    if (!review) throw new AppError(ErrorVi.REVIEW_NOT_FOUND, 404);

    await userRepository.runTransaction((tx) =>
      userRepository.softDeleteReviewWithProductStats(
        tx,
        reviewId,
        review.productId,
        userId,
      ),
    );

    return { data: null, message: SuccessVi.USER_REVIEW_DELETED };
  },

  /**
   * Thích / bỏ thích đánh giá
   * @param userId ID người dùng
   * @param reviewId ID đánh giá
   * @returns Promise<{ data: { liked: boolean }; message: string }>
   */
  async toggleLikeReview(userId: string, reviewId: string) {
    const review = await userRepository.findActiveReview(reviewId);
    if (!review) throw new AppError(ErrorVi.REVIEW_NOT_FOUND, 404);

    const existing = await userRepository.findReviewLike(reviewId, userId);

    if (existing) {
      await userRepository.removeReviewLike(reviewId, userId);
      return { data: { liked: false }, message: SuccessVi.REVIEW_LIKE_REMOVED };
    }

    await userRepository.addReviewLike(reviewId, userId);
    return { data: { liked: true }, message: SuccessVi.REVIEW_LIKED };
  },

  /**
   * Lấy danh sách sản phẩm có thể đánh giá
   * @param userId ID người dùng
   * @returns Promise<{ data: OrderItem[]; message: string }>
   */
  async getReviewableProducts(userId: string) {
    const data = await userRepository.listReviewableOrderItems(userId);
    return { data, message: SuccessVi.REVIEWABLE_PRODUCTS_RETRIEVED };
  },

  /**
   * Lấy danh sách người dùng (admin)
   * @returns Promise<{ message: string; users: AdminUserDto[] }>
   */
  async getAdminUsers() {
    const users = await userRepository.listAdminUsers();
    return {
      message: SuccessVi.ADMIN_USERS_RETRIEVED,
      users: users.map(toAdminUserDto),
    };
  },

  /**
   * Lấy thông tin người dùng (admin)
   * @param userId ID người dùng
   * @returns Promise<{ message: string; user: AdminUserDto }>
   */
  async getAdminUserById(userId: string) {
    const user = await userRepository.findAdminUser(userId);
    if (!user) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);
    return {
      message: SuccessVi.ADMIN_USER_RETRIEVED,
      user: toAdminUserDto(user),
    };
  },

  /**
   * Lấy danh sách phiên đăng nhập (admin)
   * @returns Promise<{ message: string; sessions: AdminSessionDto[] }>
   */
  async getAdminSessions() {
    const sessions = await userRepository.listActiveSessions();
    return {
      message: SuccessVi.ADMIN_SESSIONS_RETRIEVED,
      sessions: sessions.map(toAdminSessionDto),
    };
  },

  /**
   * Khóa / mở khóa người dùng (admin)
   * @param userId ID người dùng
   * @param isBlock Khóa
   * @returns Promise<{ data: null; message: string }>
   */
  async blockAdminUser(userId: string, isBlock: boolean) {
    const existing = await userRepository.findUserRole(userId);
    if (!existing) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);
    if (isAdminRole(existing.role)) {
      throw new AppError(ErrorVi.USER_CANNOT_BLOCK_ADMIN, 400);
    }

    await userRepository.blockUser(userId, isBlock);
    return {
      data: null,
      message: isBlock ? SuccessVi.USER_BLOCKED : SuccessVi.USER_UNBLOCKED,
    };
  },

  /**
   * Đăng xuất tất cả phiên của người dùng (admin)
   * @param userId ID người dùng
   * @returns Promise<{ data: null; message: string }>
   */
  async logoutAdminUser(userId: string) {
    const existing = await userRepository.findUserRole(userId);
    if (!existing) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);

    await userRepository.logoutUserSessions(userId);
    return { data: null, message: SuccessVi.USER_SESSIONS_LOGGED_OUT };
  },
};
