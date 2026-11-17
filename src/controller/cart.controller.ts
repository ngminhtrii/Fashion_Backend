import { Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { respondSuccess } from "../common/utils/response";
import { AuthRequest } from "../middleware/auth.middleware";
import { readPathParam } from "../common/utils/request";
import { cartService } from "../service/cart.service";
import {
  addCartItemSchema,
  addCartItemsBatchSchema,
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
    const result = await cartService.getCart(req.user!.id);
    respondSuccess(res, result);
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
    const result = await cartService.addItem(req.user!.id, body);
    respondSuccess(res, result);
  },
);

/**
 * Thêm nhiều sản phẩm vào giỏ (mua theo set / chọn một phần set)
 */
export const addItemsBatch = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = addCartItemsBatchSchema.parse(req.body);
    const result = await cartService.addItemsBatch(req.user!.id, body);
    respondSuccess(res, result);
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
    const result = await cartService.updateItem(req.user!.id, itemId, body);
    respondSuccess(res, result);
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
    const result = await cartService.removeItem(req.user!.id, itemId);
    respondSuccess(res, result);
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
    const result = await cartService.clearCart(req.user!.id);
    respondSuccess(res, result);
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
    const result = await cartService.toggleSelectItem(
      req.user!.id,
      itemId,
      isSelected,
    );
    respondSuccess(res, result);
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
    const result = await cartService.selectAllItems(req.user!.id, isSelected);
    respondSuccess(res, result);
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
    const result = await cartService.previewOrder(req.user!.id, body);
    respondSuccess(res, result);
  },
);
