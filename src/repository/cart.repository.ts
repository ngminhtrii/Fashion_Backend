import type { Prisma } from "@prisma/client";
import prisma from "../config/database";

/**
 * Include để lấy thông tin sản phẩm trong giỏ hàng
 */
const cartWithItemsInclude = {
  items: {
    include: {
      variant: {
        include: {
          color: true,
          product: { select: { id: true, name: true, slug: true } },
          images: { where: { isMain: true }, take: 1 },
        },
      },
      size: true,
    },
    orderBy: { id: "asc" as const },
  },
} satisfies Prisma.CartInclude;

/**
 * Repository để thao tác với giỏ hàng
 */
export const cartRepository = {
  /**
   * Thực hiện transaction
   * @param fn - hàm thực hiện transaction
   * @returns kết quả của transaction
   */
  runTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(fn);
  },

  /**
   * Tìm giỏ hàng theo userId
   * @param userId - id người dùng
   * @returns giỏ hàng
   */
  findByUserId(userId: string) {
    return prisma.cart.findUnique({ where: { userId } });
  },

  /**
   * Tạo giỏ hàng cho user
   * @param userId - id người dùng
   * @returns giỏ hàng
   */
  createForUser(userId: string) {
    return prisma.cart.create({ data: { userId } });
  },

  /**
   * Tìm giỏ hàng theo id
   * @param cartId - id giỏ hàng
   * @returns giỏ hàng
   */
  findPopulatedById(cartId: string) {
    return prisma.cart.findUnique({
      where: { id: cartId },
      include: cartWithItemsInclude,
    });
  },

  /**
   * Tìm biến thể hoạt động
   * @param tx - transaction client
   * @param variantId - id biến thể
   * @returns biến thể
   */
  findActiveVariant(tx: Prisma.TransactionClient, variantId: string) {
    return tx.variant.findFirst({
      where: { id: variantId, isActive: true, deletedAt: null },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            images: { where: { isMain: true }, take: 1 },
          },
        },
        images: { where: { isMain: true }, take: 1 },
      },
    });
  },

  /**
   * Tìm size của biến thể
   * @param tx - transaction client
   * @param variantId - id biến thể
   * @param sizeId - id size
   * @returns size
   */
  findVariantSize(
    tx: Prisma.TransactionClient,
    variantId: string,
    sizeId: string,
  ) {
    return tx.variantSize.findUnique({
      where: { variantId_sizeId: { variantId, sizeId } },
    });
  },

  /**
   * Tìm sản phẩm trong giỏ hàng
   * @param tx - transaction client
   * @param cartId - id giỏ hàng
   * @param variantId - id biến thể
   * @param sizeId - id size
   * @returns sản phẩm trong giỏ hàng
   */
  findCartItem(
    tx: Prisma.TransactionClient,
    cartId: string,
    variantId: string,
    sizeId: string,
  ) {
    return tx.cartItem.findUnique({
      where: {
        cartId_variantId_sizeId: { cartId, variantId, sizeId },
      },
    });
  },

  /**
   * Thêm hoặc cập nhật sản phẩm trong giỏ hàng
   * @param tx - transaction client
   * @param params - tham số
   * @returns sản phẩm trong giỏ hàng
   */
  upsertCartItem(
    tx: Prisma.TransactionClient,
    params: {
      existingId?: string;
      cartId: string;
      variantId: string;
      sizeId: string;
      quantity: number;
      price: Prisma.Decimal;
      productName: string;
      image: string;
    },
  ) {
    const {
      existingId,
      cartId,
      variantId,
      sizeId,
      quantity,
      price,
      productName,
      image,
    } = params;

    if (existingId) {
      return tx.cartItem.update({
        where: { id: existingId },
        data: { quantity, price },
      });
    }

    return tx.cartItem.create({
      data: {
        cartId,
        variantId,
        sizeId,
        quantity,
        price,
        productName,
        image,
      },
    });
  },

  /**
   * Tìm sản phẩm trong giỏ hàng theo id
   * @param cartId - id giỏ hàng
   * @param itemId - id sản phẩm
   * @returns sản phẩm trong giỏ hàng
   */
  findCartItemById(cartId: string, itemId: string) {
    return prisma.cartItem.findFirst({
      where: { id: itemId, cartId },
    });
  },

  /**
   * Cập nhật số lượng sản phẩm trong giỏ hàng
   * @param itemId - id sản phẩm
   * @param quantity - số lượng
   * @returns sản phẩm trong giỏ hàng
   */
  updateCartItemQuantity(itemId: string, quantity: number) {
    return prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });
  },

  /**
   * Xóa sản phẩm trong giỏ hàng
   * @param itemId - id sản phẩm
   * @returns sản phẩm trong giỏ hàng
   */
  deleteCartItem(itemId: string) {
    return prisma.cartItem.delete({ where: { id: itemId } });
  },

  /**
   * Xóa tất cả sản phẩm trong giỏ hàng
   * @param cartId - id giỏ hàng
   * @returns sản phẩm trong giỏ hàng
   */
  deleteAllItems(cartId: string) {
    return prisma.cartItem.deleteMany({ where: { cartId } });
  },

  /**
   * Cập nhật trạng thái chọn sản phẩm trong giỏ hàng
   * @param itemId - id sản phẩm
   * @param isSelected - trạng thái chọn
   * @returns sản phẩm trong giỏ hàng
   */
  updateCartItemSelection(itemId: string, isSelected: boolean) {
    return prisma.cartItem.update({
      where: { id: itemId },
      data: { isSelected },
    });
  },

  /**
   * Cập nhật trạng thái chọn tất cả sản phẩm trong giỏ hàng
   * @param cartId - id giỏ hàng
   * @param isSelected - trạng thái chọn
   * @returns sản phẩm trong giỏ hàng
   */
  updateAllItemsSelection(cartId: string, isSelected: boolean) {
    return prisma.cartItem.updateMany({
      where: { cartId },
      data: { isSelected },
    });
  },

  /**
   * Tìm giỏ hàng với sản phẩm đã chọn
   * @param userId - id người dùng
   * @returns giỏ hàng
   */
  findCartWithSelectedItems(userId: string) {
    return prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          where: { isSelected: true },
          include: {
            variant: { select: { price: true, percentDiscount: true } },
            size: true,
          },
        },
      },
    });
  },
};
