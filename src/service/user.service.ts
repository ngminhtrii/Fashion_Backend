import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import { isAdminRole, USER_ROLE } from "../common/constants/auth.constants";
import { toAdminSessionDto, toAdminUserDto } from "../mapper/user-admin.mapper";
import { userRepository } from "../repository/user.repository";
import {
  attachReviewImages,
  reviewImageRepository,
} from "../repository/review-image.repository";
import {
  deleteStoredUpload,
  deleteUploadedFile,
  finalizeStoredUploads,
} from "../common/utils/cloudinary-storage";
import {
  REVIEW_IMAGE_MAX_COUNT,
  UPLOAD_FOLDERS,
} from "../common/utils/file-storage";
import { weeklyDigestWhenLabel } from "./weekly-digest.window";
import type {
  AddressInput,
  AddressUpdateInput,
  CreateReviewInput,
  UpdateProfileInput,
  UpdateReviewInput,
  WishlistInput,
  RecentlyViewedRange,
  RecordProductViewInput,
  UpdateUserRoleInput,
} from "../dto/user/user.schemas";

export const userService = {
  /**
   * Lấy thông tin người dùng
   * @param userId ID người dùng
   * @returns Promise<{ data: User; message: string }>
   */
  async getProfile(userId: string) {
    const user = await userRepository.findProfile(userId);
    if (!user) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);
    return {
      data: { ...user, newProductDigestLabel: weeklyDigestWhenLabel() },
      message: SuccessMessages.PROFILE_RETRIEVED,
    };
  },

  /**
   * Cập nhật thông tin người dùng
   * @param userId ID người dùng
   * @param input Input
   * @returns Promise<{ data: User; message: string }>
   */
  async updateProfile(userId: string, input: UpdateProfileInput) {
    const user = await userRepository.updateProfile(userId, input);
    return { data: user, message: SuccessMessages.PROFILE_UPDATED };
  },

  /**
   * Lấy danh sách địa chỉ
   * @param userId ID người dùng
   * @returns Promise<{ data: Address[]; message: string }>
   */
  async getAddresses(userId: string) {
    const data = await userRepository.listAddresses(userId);
    return { data, message: SuccessMessages.ADDRESSES_RETRIEVED };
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
      message: SuccessMessages.ADDRESS_CREATED,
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
    if (!existing) throw new AppError(ErrorMessages.ADDRESS_NOT_FOUND, 404);

    if (input.isDefault) {
      await userRepository.clearDefaultAddresses(userId);
    }

    const address = await userRepository.updateAddress(addressId, input);
    return { data: address, message: SuccessMessages.ADDRESS_UPDATED };
  },

  /**
   * Xóa địa chỉ
   * @param userId ID người dùng
   * @param addressId ID địa chỉ
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteAddress(userId: string, addressId: string) {
    const existing = await userRepository.findAddressById(addressId, userId);
    if (!existing) throw new AppError(ErrorMessages.ADDRESS_NOT_FOUND, 404);

    await userRepository.deleteAddress(addressId);

    if (existing.isDefault) {
      const nextAddress = await userRepository.findLatestAddress(userId);
      if (nextAddress) {
        await userRepository.updateAddress(nextAddress.id, {
          isDefault: true,
        });
      }
    }

    return { data: null, message: SuccessMessages.ADDRESS_DELETED };
  },

  /**
   * Lấy danh sách yêu thích
   * @param userId ID người dùng
   * @returns Promise<{ data: Wishlist[]; message: string }>
   */
  async getWishlist(userId: string) {
    const data = await userRepository.listWishlist(userId);
    return { data, message: SuccessMessages.WISHLIST_RETRIEVED };
  },

  /**
   * Thêm vào yêu thích
   * @param userId ID người dùng
   * @param input Input
   * @returns Promise<{ data: Wishlist; message: string; statusCode: number }>
   */
  async addToWishlist(userId: string, input: WishlistInput) {
    const product = await userRepository.findActiveProduct(input.productId);
    if (!product) throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);

    const existing = await userRepository.findWishlistByUserProduct(
      userId,
      input.productId,
    );
    if (existing) throw new AppError(ErrorMessages.WISHLIST_EXISTS, 409);

    const item = await userRepository.createWishlistItem({
      userId,
      productId: input.productId,
      variantId: input.variantId,
    });

    return {
      data: item,
      message: SuccessMessages.WISHLIST_ITEM_ADDED,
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
    if (!item) throw new AppError(ErrorMessages.WISHLIST_ITEM_NOT_FOUND, 404);

    await userRepository.deleteWishlistItem(wishlistItemId);
    return { data: null, message: SuccessMessages.WISHLIST_ITEM_REMOVED };
  },

  /**
   * Lấy sản phẩm đã xem trong 30 ngày, lọc hôm nay hoặc tuần này.
   */
  async getRecentlyViewed(userId: string, range: RecentlyViewedRange) {
    const data = await userRepository.listRecentlyViewed(userId, range);
    return { data, message: SuccessMessages.RECENTLY_VIEWED_RETRIEVED };
  },

  /**
   * Ghi nhận lần xem trang chi tiết. Cập nhật thời điểm nếu đã xem trước đó.
   */
  async recordProductView(userId: string, input: RecordProductViewInput) {
    const product = await userRepository.findActiveProduct(input.productId);
    if (!product) throw new AppError(ErrorMessages.PRODUCT_NOT_FOUND, 404);

    const item = await userRepository.recordProductView(userId, input.productId);
    return { data: item, message: SuccessMessages.RECENTLY_VIEWED_RECORDED };
  },

  /**
   * Xóa một sản phẩm khỏi danh sách đã xem.
   */
  async removeRecentlyViewed(userId: string, productId: string) {
    const removed = await userRepository.deleteRecentlyViewed(userId, productId);
    if (!removed) {
      throw new AppError(ErrorMessages.RECENTLY_VIEWED_NOT_FOUND, 404);
    }
    return { data: null, message: SuccessMessages.RECENTLY_VIEWED_REMOVED };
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
    return {
      data: await attachReviewImages(reviews),
      total,
      message: SuccessMessages.LIST_RETRIEVED,
    };
  },

  /**
   * Tạo đánh giá
   * @param userId ID người dùng
   * @param input Input
   * @returns Promise<{ data: Review; message: string; statusCode: number }>
   */
  async createReview(
    userId: string,
    input: CreateReviewInput,
    files: Express.Multer.File[] = [],
  ) {
    const orderItem = await userRepository.findCompletedOrderItem(
      input.orderItemId,
      userId,
    );
    if (!orderItem) {
      throw new AppError(ErrorMessages.REVIEW_ORDER_ITEM_INVALID, 400);
    }

    const productId = orderItem.variant.productId;
    const existing = await userRepository.findReviewByOrderItemId(
      input.orderItemId,
    );
    if (existing) throw new AppError(ErrorMessages.REVIEW_ALREADY_EXISTS, 409);

    if (files.length > REVIEW_IMAGE_MAX_COUNT) {
      throw new AppError(ErrorMessages.REVIEW_IMAGE_LIMIT, 400);
    }

    const uploadedFiles =
      files.length > 0
        ? await finalizeStoredUploads(
            files,
            UPLOAD_FOLDERS.reviews,
            (index) => `review-${userId.slice(0, 8)}-${Date.now()}-${index + 1}`,
          )
        : [];

    const review = await userRepository
      .runTransaction(async (tx) => {
        const created = await userRepository.createReviewWithProductStats(
          tx,
          {
            userId,
            productId,
            orderItemId: input.orderItemId,
            rating: input.rating,
            content: input.content,
          },
          productId,
        );
        if (uploadedFiles.length > 0) {
          await reviewImageRepository.insertMany(
            tx,
            created.id,
            uploadedFiles.map((file, index) => ({
              url: file.path,
              publicId: file.filename,
              sortOrder: index,
            })),
          );
        }
        return created;
      })
      .catch(async (error) => {
        const cleanupResults = await Promise.allSettled(
          uploadedFiles.map((file) => deleteUploadedFile(file)),
        );
        cleanupResults
          .filter((result) => result.status === "rejected")
          .forEach((result) =>
            console.error(
              "Could not remove review images after creation failure:",
              result.reason,
            ),
          );
        throw error;
      });

    const [reviewWithImages] = await attachReviewImages([review]);
    return {
      data: reviewWithImages,
      message: SuccessMessages.USER_REVIEW_CREATED,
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
    files: Express.Multer.File[] = [],
  ) {
    const review = await userRepository.findUserReview(reviewId, userId);
    if (!review) throw new AppError(ErrorMessages.REVIEW_NOT_FOUND, 404);

    const existingImages = await reviewImageRepository.listByReviewId(reviewId);
    const removeImageIds = input.removeImageIds ?? [];
    const remainingCount =
      existingImages.filter((image) => !removeImageIds.includes(image.id))
        .length + files.length;
    if (remainingCount > REVIEW_IMAGE_MAX_COUNT) {
      throw new AppError(ErrorMessages.REVIEW_IMAGE_LIMIT, 400);
    }

    const uploadedFiles =
      files.length > 0
        ? await finalizeStoredUploads(
            files,
            UPLOAD_FOLDERS.reviews,
            (index) =>
              `review-${userId.slice(0, 8)}-${Date.now()}-${index + 1}`,
          )
        : [];

    const { updated, removedImages } = await userRepository.runTransaction(
      async (tx) => {
        const nextReview = await userRepository.updateReviewWithProductStats(
          tx,
          reviewId,
          {
            rating: input.rating,
            content: input.content,
          },
          review.productId,
          input.rating !== undefined,
        );
        const deleted = await reviewImageRepository.deleteByIds(
          tx,
          reviewId,
          removeImageIds,
        );
        if (uploadedFiles.length > 0) {
          const startOrder =
            existingImages.filter(
              (image) => !removeImageIds.includes(image.id),
            ).length;
          await reviewImageRepository.insertMany(
            tx,
            reviewId,
            uploadedFiles.map((file, index) => ({
              url: file.path,
              publicId: file.filename,
              sortOrder: startOrder + index,
            })),
          );
        }
        return { updated: nextReview, removedImages: deleted };
      },
    ).catch(async (error) => {
      const cleanupResults = await Promise.allSettled(
        uploadedFiles.map((file) => deleteUploadedFile(file)),
      );
      cleanupResults
        .filter((result) => result.status === "rejected")
        .forEach((result) =>
          console.error(
            "Could not remove review images after update failure:",
            result.reason,
          ),
        );
      throw error;
    });

    await Promise.all(
      removedImages.map((image) => deleteStoredUpload(image.publicId)),
    );

    const [reviewWithImages] = await attachReviewImages([updated]);
    return {
      data: reviewWithImages,
      message: SuccessMessages.USER_REVIEW_UPDATED,
    };
  },

  /**
   * Xóa đánh giá
   * @param userId ID người dùng
   * @param reviewId ID đánh giá
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteReview(userId: string, reviewId: string) {
    const review = await userRepository.findUserReview(reviewId, userId);
    if (!review) throw new AppError(ErrorMessages.REVIEW_NOT_FOUND, 404);

    await userRepository.runTransaction((tx) =>
      userRepository.softDeleteReviewWithProductStats(
        tx,
        reviewId,
        review.productId,
        userId,
      ),
    );

    return { data: null, message: SuccessMessages.USER_REVIEW_DELETED };
  },

  /**
   * Thích / bỏ thích đánh giá
   * @param userId ID người dùng
   * @param reviewId ID đánh giá
   * @returns Promise<{ data: { liked: boolean }; message: string }>
   */
  async toggleLikeReview(userId: string, reviewId: string) {
    const review = await userRepository.findActiveReview(reviewId);
    if (!review) throw new AppError(ErrorMessages.REVIEW_NOT_FOUND, 404);

    const existing = await userRepository.findReviewLike(reviewId, userId);

    if (existing) {
      await userRepository.removeReviewLike(reviewId, userId);
      return { data: { liked: false }, message: SuccessMessages.REVIEW_LIKE_REMOVED };
    }

    await userRepository.addReviewLike(reviewId, userId);
    return { data: { liked: true }, message: SuccessMessages.REVIEW_LIKED };
  },

  /**
   * Lấy danh sách sản phẩm có thể đánh giá
   * @param userId ID người dùng
   * @returns Promise<{ data: OrderItem[]; message: string }>
   */
  async getReviewableProducts(userId: string) {
    const data = await userRepository.listReviewableOrderItems(userId);
    return { data, message: SuccessMessages.REVIEWABLE_PRODUCTS_RETRIEVED };
  },

  /**
   * Lấy danh sách người dùng (admin)
   * @returns Promise<{ message: string; users: AdminUserDto[] }>
   */
  async getAdminUsers() {
    const users = await userRepository.listAdminUsers();
    return {
      message: SuccessMessages.ADMIN_USERS_RETRIEVED,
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
    if (!user) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);
    return {
      message: SuccessMessages.ADMIN_USER_RETRIEVED,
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
      message: SuccessMessages.ADMIN_SESSIONS_RETRIEVED,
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
    if (!existing) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);
    if (isAdminRole(existing.role)) {
      throw new AppError(ErrorMessages.USER_CANNOT_BLOCK_ADMIN, 400);
    }

    await userRepository.blockUser(userId, isBlock);
    return {
      data: null,
      message: isBlock ? SuccessMessages.USER_BLOCKED : SuccessMessages.USER_UNBLOCKED,
    };
  },

  /**
   * Đăng xuất tất cả phiên của người dùng (admin)
   * @param userId ID người dùng
   * @returns Promise<{ data: null; message: string }>
   */
  async logoutAdminUser(userId: string) {
    const existing = await userRepository.findUserRole(userId);
    if (!existing) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);

    await userRepository.logoutUserSessions(userId);
    return { data: null, message: SuccessMessages.USER_SESSIONS_LOGGED_OUT };
  },

  /**
   * Đổi vai trò người dùng (admin). Hủy mọi phiên để JWT cũ không còn hiệu lực.
   * @param actorId ID quản trị viên đang thao tác
   * @param userId ID người dùng bị đổi vai trò
   * @param role Vai trò mới
   * @returns Promise<{ data: null; message: string }>
   */
  async updateAdminUserRole(
    actorId: string,
    userId: string,
    role: UpdateUserRoleInput["role"],
  ) {
    if (actorId === userId) {
      throw new AppError(ErrorMessages.USER_CANNOT_CHANGE_OWN_ROLE, 400);
    }

    const existing = await userRepository.findUserRole(userId);
    if (!existing) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);

    if (existing.role === role) {
      return { data: null, message: SuccessMessages.USER_ROLE_UPDATED };
    }

    if (isAdminRole(existing.role) && role !== USER_ROLE.ADMIN) {
      const counted = await userRepository.countAdmins();
      if (Number(counted?.count ?? 0) <= 1) {
        throw new AppError(ErrorMessages.USER_CANNOT_DEMOTE_LAST_ADMIN, 400);
      }
    }

    await userRepository.updateUserRole(userId, role);
    await userRepository.logoutUserSessions(userId);
    return { data: null, message: SuccessMessages.USER_ROLE_UPDATED };
  },
};
