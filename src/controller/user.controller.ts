import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import {
  respondSuccess,
  respondAdmin,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam } from "../common/utils/request";
import { AuthRequest } from "../middleware/auth.middleware";
import { userService } from "../service/user.service";
import {
  updateProfileSchema,
  addressSchema,
  addressUpdateSchema,
  wishlistSchema,
  recentlyViewedQuerySchema,
  recordProductViewSchema,
  createReviewSchema,
  updateReviewSchema,
  blockUserSchema,
  updateUserRoleSchema,
} from "../dto/user/user.schemas";

/**
 * Lấy thông tin người dùng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getProfile = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.getProfile(req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật thông tin người dùng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateProfile = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = updateProfileSchema.parse(req.body);
    const result = await userService.updateProfile(req.user!.id, body);
    respondSuccess(res, result);
  },
);

/**
 * Lấy danh sách địa chỉ
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getAddresses = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.getAddresses(req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Tạo địa chỉ
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const createAddress = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = addressSchema.parse(req.body);
    const result = await userService.createAddress(req.user!.id, body);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật địa chỉ
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateAddress = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "address id");
    const body = addressUpdateSchema.parse(req.body);
    const result = await userService.updateAddress(req.user!.id, id, body);
    respondSuccess(res, result);
  },
);

/**
 * Xóa địa chỉ
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteAddress = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "address id");
    const result = await userService.deleteAddress(req.user!.id, id);
    respondSuccess(res, result);
  },
);

/**
 * Lấy danh sách yêu thích
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getWishlist = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.getWishlist(req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Thêm vào yêu thích
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const addToWishlist = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = wishlistSchema.parse(req.body);
    const result = await userService.addToWishlist(req.user!.id, body);
    respondSuccess(res, result);
  },
);

/**
 * Xóa khỏi yêu thích
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const removeFromWishlist = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "wishlist item id");
    const result = await userService.removeFromWishlist(req.user!.id, id);
    respondSuccess(res, result);
  },
);

/**
 * Lấy sản phẩm đã xem
 */
export const getRecentlyViewed = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { range } = recentlyViewedQuerySchema.parse(req.query);
    const result = await userService.getRecentlyViewed(req.user!.id, range);
    respondSuccess(res, result);
  },
);

/**
 * Ghi nhận sản phẩm vừa xem
 */
export const recordProductView = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = recordProductViewSchema.parse(req.body);
    const result = await userService.recordProductView(req.user!.id, body);
    respondSuccess(res, result);
  },
);

/**
 * Xóa một sản phẩm khỏi danh sách đã xem
 */
export const removeRecentlyViewed = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const productId = readPathParam(req.params.productId, "product id");
    const result = await userService.removeRecentlyViewed(
      req.user!.id,
      productId,
    );
    respondSuccess(res, result);
  },
);

/**
 * Lấy đánh giá của tôi
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getMyReviews = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { page, limit } = getPaginationParams(req);
    const result = await userService.getMyReviews(req.user!.id, {
      page,
      limit,
    });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

/**
 * Tạo đánh giá
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const createReview = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = createReviewSchema.parse(req.body);
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const result = await userService.createReview(req.user!.id, body, files);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật đánh giá
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateReview = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "review id");
    const body = updateReviewSchema.parse(req.body);
    const files = (req.files as Express.Multer.File[] | undefined) ?? [];
    const result = await userService.updateReview(req.user!.id, id, body, files);
    respondSuccess(res, result);
  },
);

/**
 * Xóa đánh giá
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteReview = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "review id");
    const result = await userService.deleteReview(req.user!.id, id);
    respondSuccess(res, result);
  },
);

/**
 * Thích / bỏ thích đánh giá
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const toggleLikeReview = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "review id");
    const result = await userService.toggleLikeReview(req.user!.id, id);
    respondSuccess(res, result);
  },
);

/**
 * Sản phẩm có thể đánh giá
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getReviewableProducts = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.getReviewableProducts(req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Danh sách người dùng (admin)
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getAdminUsers = asyncHandler(
  async (_req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.getAdminUsers();
    respondAdmin(res, result);
  },
);

/**
 * Chi tiết người dùng (admin)
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getAdminUserById = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = readPathParam(req.params.id, "user id");
    const result = await userService.getAdminUserById(userId);
    respondAdmin(res, result);
  },
);

/**
 * Phiên đăng nhập (admin)
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getAdminSessions = asyncHandler(
  async (_req: AuthRequest, res: Response): Promise<void> => {
    const result = await userService.getAdminSessions();
    respondAdmin(res, result);
  },
);

/**
 * Khóa / mở khóa người dùng (admin)
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const blockAdminUser = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = readPathParam(req.params.id, "user id");
    const { is_block } = blockUserSchema.parse(req.body);
    const result = await userService.blockAdminUser(userId, is_block);
    respondSuccess(res, result);
  },
);

/**
 * Đăng xuất tất cả phiên của người dùng (admin)
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const logoutAdminUser = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = readPathParam(req.params.id, "user id");
    const result = await userService.logoutAdminUser(userId);
    respondSuccess(res, result);
  },
);

/**
 * Đổi vai trò người dùng (admin)
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateAdminUserRole = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const userId = readPathParam(req.params.id, "user id");
    const { role } = updateUserRoleSchema.parse(req.body);
    const result = await userService.updateAdminUserRole(req.user!.id, userId, role);
    respondSuccess(res, result);
  },
);
