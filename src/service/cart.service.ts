import { AppError } from "../exceptions/app-error";
import { calcShippingFee } from "../common/constants/order.constants";
import { SuccessMessages } from "../common/constants/success-messages.vi";
import type { PoolClient } from "pg";
import type {
  AddCartItemInput,
  AddCartItemsBatchInput,
  PreviewOrderInput,
  UpdateCartItemInput,
} from "../dto/cart/cart.schemas";
import { cartRepository } from "../repository/cart.repository";
import { couponService } from "./coupon.service";

/**
 * Lấy hoặc tạo giỏ hàng theo userId.
 * @param userId - id người dùng
 * @return bản ghi cart
 */
const getOrCreateCartRecord = async (userId: string) => {
  let cart = await cartRepository.findByUserId(userId);
  if (!cart) {
    cart = await cartRepository.createForUser(userId);
  }
  return cart;
};

/**
 * Nạp giỏ hàng kèm items và quan hệ hiển thị.
 * @param cartId - id giỏ hàng
 * @return giỏ hàng đầy đủ
 */
const loadPopulatedCart = (cartId: string) =>
  cartRepository.findPopulatedById(cartId);

/**
 * Lấy giỏ hàng của user; tạo mới nếu chưa có.
 * @param userId - id người dùng
 * @return giỏ hàng đã populate
 */
const requireCartForUser = async (userId: string) => {
  const cart = await cartRepository.findByUserId(userId);
  if (!cart) {
    throw new AppError("Không tìm thấy giỏ hàng", 404);
  }
  return cart;
};

/**
 * Kiểm tra tồn kho đủ cho số lượng yêu cầu.
 * @param available - số lượng tồn
 * @param requested - số lượng cần
 */
const assertStockAvailable = (available: number, requested: number) => {
  if (available < requested) {
    throw new AppError(`Chỉ còn ${available} sản phẩm trong kho`, 400);
  }
};

const getOrCreateCartInTx = async (tx: PoolClient, userId: string) => {
  let cartRow = await tx
    .query<{ id: string; userId: string }>(
      `SELECT cart_id AS "id", user_id AS "userId" FROM cart WHERE user_id = $1 LIMIT 1`,
      [userId],
    )
    .then((r) => r.rows[0] ?? null);
  if (!cartRow) {
    cartRow = await tx
      .query<{ id: string; userId: string }>(
        `INSERT INTO cart (user_id, updated_at) VALUES ($1, NOW())
         RETURNING cart_id AS "id", user_id AS "userId"`,
        [userId],
      )
      .then((r) => r.rows[0]);
  }
  return cartRow;
};

/** Upsert một dòng giỏ trong transaction đang mở. */
const upsertCartLineInTx = async (
  tx: PoolClient,
  cartId: string,
  input: AddCartItemInput,
) => {
  const { variantId, sizeId, quantity } = input;

  const variant = await cartRepository.findActiveVariant(tx, variantId);
  if (!variant) {
    throw new AppError("Biến thể không tồn tại hoặc đã ngừng bán", 404);
  }

  const variantSize = await cartRepository.findVariantSize(
    tx,
    variantId,
    sizeId,
  );
  if (!variantSize) {
    throw new AppError("Size không khả dụng cho biến thể này", 404);
  }

  const existing = await cartRepository.findCartItem(
    tx,
    cartId,
    variantId,
    sizeId,
  );

  const newQty = existing ? existing.quantity + quantity : quantity;
  assertStockAvailable(variantSize.quantity, newQty);

  const productName = variant.product?.name ?? "";
  const image =
    variant.images[0]?.url || variant.product?.images?.[0]?.url || "";

  await cartRepository.upsertCartItem(tx, {
    existingId: existing?.id,
    cartId,
    variantId,
    sizeId,
    quantity: newQty,
    price: variant.price,
    productName,
    image,
  });
};

export const cartService = {
  async getCart(userId: string) {
    const cart = await getOrCreateCartRecord(userId);
    const data = await loadPopulatedCart(cart!.id);
    return { data, message: SuccessMessages.CART_RETRIEVED };
  },

  async addItem(userId: string, input: AddCartItemInput) {
    const cart = await cartRepository.runTransaction(async (tx) => {
      const cartRecord = await getOrCreateCartInTx(tx, userId);
      await upsertCartLineInTx(tx, cartRecord.id, input);
      return cartRecord;
    });

    const data = await loadPopulatedCart(cart.id);
    return {
      data,
      message: SuccessMessages.CART_ITEM_ADDED,
      statusCode: 201,
    };
  },

  async addItemsBatch(userId: string, input: AddCartItemsBatchInput) {
    const cart = await cartRepository.runTransaction(async (tx) => {
      const cartRecord = await getOrCreateCartInTx(tx, userId);
      for (const item of input.items) {
        await upsertCartLineInTx(tx, cartRecord.id, item);
      }
      return cartRecord;
    });

    const data = await loadPopulatedCart(cart.id);
    return {
      data,
      message: SuccessMessages.CART_ITEMS_BATCH_ADDED,
      statusCode: 201,
    };
  },

  async updateItem(userId: string, itemId: string, input: UpdateCartItemInput) {
    const { quantity } = input;
    const cart = await requireCartForUser(userId);

    const item = await cartRepository.findCartItemById(cart.id, itemId);
    if (!item) {
      throw new AppError("Không tìm thấy sản phẩm trong giỏ", 404);
    }

    await cartRepository.runTransaction(async (tx) => {
      const variantSize = await cartRepository.findVariantSize(
        tx,
        item.variantId,
        item.sizeId,
      );
      if (!variantSize) {
        throw new AppError("Size không khả dụng cho biến thể này", 404);
      }
      assertStockAvailable(variantSize.quantity, quantity);
      await tx.query(
        `UPDATE cart_item SET quantity = $1 WHERE cart_item_id = $2`,
        [quantity, itemId],
      );
    });

    const data = await loadPopulatedCart(cart.id);
    return { data, message: SuccessMessages.CART_UPDATED };
  },

  async removeItem(userId: string, itemId: string) {
    const cart = await requireCartForUser(userId);
    const item = await cartRepository.findCartItemById(cart.id, itemId);
    if (!item) {
      throw new AppError("Không tìm thấy sản phẩm trong giỏ", 404);
    }

    await cartRepository.deleteCartItem(itemId);
    const data = await loadPopulatedCart(cart.id);
    return { data, message: SuccessMessages.CART_ITEM_REMOVED };
  },

  async clearCart(userId: string) {
    const cart = await requireCartForUser(userId);
    await cartRepository.deleteAllItems(cart.id);
    return { data: null, message: SuccessMessages.CART_CLEARED };
  },

  async toggleSelectItem(userId: string, itemId: string, isSelected: boolean) {
    const cart = await requireCartForUser(userId);
    const item = await cartRepository.findCartItemById(cart.id, itemId);
    if (!item) {
      throw new AppError("Không tìm thấy sản phẩm trong giỏ", 404);
    }

    await cartRepository.updateCartItemSelection(itemId, isSelected);
    return { data: null, message: SuccessMessages.CART_ITEM_SELECTION_UPDATED };
  },

  async selectAllItems(userId: string, isSelected: boolean) {
    const cart = await requireCartForUser(userId);
    await cartRepository.updateAllItemsSelection(cart.id, isSelected);
    return {
      data: null,
      message: isSelected
        ? SuccessMessages.CART_ALL_ITEMS_SELECTED
        : SuccessMessages.CART_ALL_ITEMS_DESELECTED,
    };
  },

  async previewOrder(userId: string, input: PreviewOrderInput) {
    const { couponCode } = input;

    const cart = await cartRepository.findCartWithSelectedItems(userId);
    if (!cart || cart.items.length === 0) {
      throw new AppError("Chưa chọn sản phẩm nào trong giỏ", 400);
    }

    const subTotal = cart.items.reduce(
      (acc, item) => acc + Number(item.price) * item.quantity,
      0,
    );
    const shippingFee = calcShippingFee(subTotal);
    let discount = 0;
    let couponInfo: {
      id: string;
      code: string;
      type: string;
      value: unknown;
      maxDiscount: unknown;
      discount: number;
    } | null = null;

    if (couponCode) {
      const resolved = await couponService.resolveForCheckout(
        userId,
        couponCode,
        subTotal,
      );
      discount = resolved.discount;
      couponInfo = {
        id: resolved.coupon.id,
        code: resolved.coupon.code,
        type: resolved.coupon.type,
        value: resolved.coupon.value,
        maxDiscount: resolved.coupon.maxDiscount,
        discount,
      };
    }

    const total = subTotal + shippingFee - discount;

    return {
      data: {
        items: cart.items,
        subTotal,
        shippingFee,
        discount,
        total,
        coupon: couponInfo,
      },
      message: SuccessMessages.CART_ORDER_PREVIEW,
    };
  },
};
