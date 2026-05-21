import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { successResponse } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { readPathParam } from "../common/utils/request";
import { cartService } from "../service/cart/cart.service";
import {
  addCartItemSchema,
  previewOrderSchema,
  selectAllCartItemsSchema,
  toggleCartItemSelectSchema,
  updateCartItemSchema,
} from "../dto/cart/cart.schemas";

/**
 * Lấy giỏ hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getCart = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const cart = await cartService.getCart(req.user!.id);
    successResponse(res, cart, "Lấy giỏ hàng thành công");
  },
);

/**
 * Thêm sản phẩm vào giỏ hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const addItem = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = addCartItemSchema.parse(req.body);
    const cart = await cartService.addItem(req.user!.id, body);
    successResponse(res, cart, "Thêm vào giỏ hàng thành công", 201);
  },
);

/**
 * Cập nhật số lượng sản phẩm trong giỏ hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateItem = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const itemId = readPathParam(req.params.itemId, "item id");
    const body = updateCartItemSchema.parse(req.body);
    const cart = await cartService.updateItem(req.user!.id, itemId, body);
    successResponse(res, cart, "Cập nhật giỏ hàng thành công");
  },
);

/**
 * Xóa sản phẩm khỏi giỏ hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const removeItem = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const itemId = readPathParam(req.params.itemId, "item id");
    const cart = await cartService.removeItem(req.user!.id, itemId);
    successResponse(res, cart, "Xóa sản phẩm khỏi giỏ thành công");
  },
);

/**
 * Xóa toàn bộ giỏ hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const clearCart = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    await cartService.clearCart(req.user!.id);
    successResponse(res, null, "Đã xóa toàn bộ giỏ hàng");
  },
);

/**
 * Chọn/bỏ chọn sản phẩm trong giỏ hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const toggleSelectItem = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const itemId = readPathParam(req.params.itemId, "item id");
    const { isSelected } = toggleCartItemSelectSchema.parse(req.body);
    await cartService.toggleSelectItem(req.user!.id, itemId, isSelected);
    successResponse(res, null, "Cập nhật chọn sản phẩm thành công");
  },
);

/**
 * Chọn tất cả sản phẩm trong giỏ hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const selectAllItems = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { isSelected } = selectAllCartItemsSchema.parse(req.body);
    await cartService.selectAllItems(req.user!.id, isSelected);
    successResponse(
      res,
      null,
      isSelected ? "Đã chọn tất cả sản phẩm" : "Đã bỏ chọn tất cả sản phẩm",
    );
  },
);

/**
 * Xem trước đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const previewOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = previewOrderSchema.parse(req.body);
    const preview = await cartService.previewOrder(req.user!.id, body);
    successResponse(res, preview, "Xem trước đơn hàng thành công");
  },
);
