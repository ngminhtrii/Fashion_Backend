import type { OrderStatus, Prisma } from "@prisma/client";
import prisma from "../config/database";

export const orderListItemsInclude = {
  take: 3,
  include: {
    variant: {
      select: {
        id: true,
        color: { select: { id: true, name: true, code: true, type: true } },
        product: { select: { id: true, name: true, slug: true } },
      },
    },
    size: { select: { id: true, value: true, description: true } },
  },
};

export const orderRepository = {
  /**
   * Tìm kiếm các đơn hàng
   * @param where - Điều kiện
   * @param skip - Số lượng
   * @param limit - Số lượng
   * @param isAdmin - Có phải là admin không
   * @returns Prisma.Order[]
   */
  findManyOrders(
    where: Prisma.OrderWhereInput,
    skip: number,
    limit: number,
    isAdmin: boolean,
  ) {
    return prisma.order.findMany({
      where,
      skip,
      take: limit,
      include: {
        items: orderListItemsInclude,
        user: isAdmin
          ? { select: { id: true, name: true, email: true } }
          : false,
      },
      orderBy: { createdAt: "desc" },
    });
  },

  /**
   * Đếm số lượng đơn hàng
   * @param where - Điều kiện
   * @returns number
   */
  countOrders(where: Prisma.OrderWhereInput) {
    return prisma.order.count({ where });
  },

  /**
   * Tìm địa chỉ của người dùng
   * @param addressId - ID địa chỉ
   * @param userId - ID người dùng
   * @returns Prisma.Address | null
   */
  findAddressForUser(addressId: string, userId: string) {
    return prisma.address.findFirst({ where: { id: addressId, userId } });
  },

  /**
   * Tìm giỏ hàng của người dùng
   * @param userId - ID người dùng
   * @returns Prisma.Cart | null
   */
  findCartWithSelectedItems(userId: string) {
    return prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          where: { isSelected: true },
          include: {
            variant: {
              include: {
                product: { select: { name: true } },
                images: { where: { isMain: true }, take: 1 },
                sizes: { where: { sizeId: { not: undefined } } },
              },
            },
            size: true,
          },
        },
      },
    });
  },

  /**
   * Tìm đơn hàng đầu tiên
   * @param where - Điều kiện
   * @returns Prisma.Order | null
   */
  findOrderFirst(where: Prisma.OrderWhereInput) {
    return prisma.order.findFirst({ where });
  },

  /**
   * Tìm đơn hàng theo ID
   * @param where - Điều kiện
   * @param isAdmin - Có phải là admin không
   * @returns Prisma.Order | null
   */
  findOrderByIdForDetail(where: Prisma.OrderWhereInput, isAdmin: boolean) {
    return prisma.order.findFirst({
      where,
      include: {
        items: {
          include: {
            variant: {
              include: {
                color: true,
                product: { select: { id: true, name: true, slug: true } },
              },
            },
            size: true,
            review: { select: { id: true, rating: true } },
          },
        },
        statusHistory: { orderBy: { updatedAt: "asc" } },
        paymentHistory: { orderBy: { updatedAt: "asc" } },
        paymentTransactions: { orderBy: { createdAt: "desc" } },
        cancelRequest: true,
        user: isAdmin
          ? { select: { id: true, name: true, email: true, phone: true } }
          : false,
      },
    });
  },

  /**
   * Tìm yêu cầu hủy đơn hàng
   * @param orderId - ID đơn hàng
   * @returns Prisma.CancelRequest | null
   */
  findCancelRequestByOrderId(orderId: string) {
    return prisma.cancelRequest.findUnique({ where: { orderId } });
  },

  /**
   * Tìm yêu cầu hủy đơn hàng của người dùng
   * @param userId - ID người dùng
   * @returns Prisma.CancelRequest[]
   */
  findUserCancelRequests(userId: string) {
    return prisma.cancelRequest.findMany({
      where: { userId },
      include: {
        order: {
          select: {
            id: true,
            code: true,
            status: true,
            totalAfterDiscountAndShipping: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  /**
   * Tìm đơn hàng theo ID
   * @param id - ID đơn hàng
   * @returns Prisma.Order | null
   */
  findOrderById(id: string) {
    return prisma.order.findUnique({ where: { id } });
  },

  /**
   * Tìm nhiều yêu cầu hủy đơn hàng
   * @param where - Điều kiện
   * @param skip - Số lượng
   * @param limit - Số lượng
   * @returns Prisma.CancelRequest[]
   */
  findManyCancelRequests(
    where: Prisma.CancelRequestWhereInput,
    skip: number,
    limit: number,
  ) {
    return prisma.cancelRequest.findMany({
      where,
      skip,
      take: limit,
      include: {
        order: {
          select: {
            id: true,
            code: true,
            status: true,
            totalAfterDiscountAndShipping: true,
            paymentMethod: true,
            paymentStatus: true,
            createdAt: true,
            user: { select: { name: true, email: true } },
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  /**
   * Đếm số lượng yêu cầu hủy đơn hàng
   * @param where - Điều kiện
   * @returns number
   */
  countCancelRequests(where: Prisma.CancelRequestWhereInput) {
    return prisma.cancelRequest.count({ where });
  },

  /**
   * Tìm yêu cầu hủy đơn hàng theo ID
   * @param id - ID yêu cầu hủy đơn hàng
   * @returns Prisma.CancelRequest | null
   */
  findCancelRequestById(id: string) {
    return prisma.cancelRequest.findUnique({ where: { id } });
  },

  /**
   * Tìm đơn hàng có thể hoàn trả
   * @param id - ID đơn hàng
   * @param userId - ID người dùng
   * @returns Prisma.Order | null
   */
  findOrderEligibleForRepay(id: string, userId: string) {
    return prisma.order.findFirst({
      where: {
        id,
        userId,
        paymentMethod: "vnpay",
        OR: [
          { paymentStatus: "failed", status: "cancelled" },
          { paymentStatus: "pending", status: "pending" },
        ],
      },
    });
  },

  /**
   * Tìm kích thước biến thể
   * @param tx - Transaction
   * @param variantId - ID biến thể
   * @param sizeId - ID kích thước
   * @returns Prisma.VariantSize | null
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
   * Tạo đơn hàng trong transaction
   * @param tx - Transaction
   * @param data - Dữ liệu đơn hàng
   * @returns Prisma.Order
   */
  createOrderInTransaction(
    tx: Prisma.TransactionClient,
    data: Prisma.OrderUncheckedCreateInput,
  ) {
    return tx.order.create({
      data,
      include: { items: true },
    });
  },

  /**
   * Giảm số lượng kích thước biến thể
   * @param tx - Transaction
   * @param variantId - ID biến thể
   * @param sizeId - ID kích thước
   * @param quantity - Số lượng
   * @returns Prisma.VariantSize
   */
  decrementVariantSize(
    tx: Prisma.TransactionClient,
    variantId: string,
    sizeId: string,
    quantity: number,
  ) {
    return tx.variantSize.update({
      where: { variantId_sizeId: { variantId, sizeId } },
      data: { quantity: { decrement: quantity } },
    });
  },

  /**
   * Tăng số lượng sử dụng coupon
   * @param tx - Transaction
   * @param couponId - ID coupon
   * @returns Prisma.Coupon
   */
  incrementCouponUses(tx: Prisma.TransactionClient, couponId: string) {
    return tx.coupon.update({
      where: { id: couponId },
      data: { currentUses: { increment: 1 } },
    });
  },

  /**
   * Đánh dấu coupon đã sử dụng
   * @param tx - Transaction
   * @param userId - ID người dùng
   * @param couponId - ID coupon
   * @returns Prisma.UserCoupon
   */
  markUserCouponUsed(
    tx: Prisma.TransactionClient,
    userId: string,
    couponId: string,
  ) {
    return tx.userCoupon.update({
      where: { userId_couponId: { userId, couponId } },
      data: { isUsed: true, usedAt: new Date() },
    });
  },

  /**
   * Xóa các sản phẩm đã chọn trong giỏ hàng
   * @param tx - Transaction
   * @param cartId - ID giỏ hàng
   * @returns number
   */
  deleteSelectedCartItems(tx: Prisma.TransactionClient, cartId: string) {
    return tx.cartItem.deleteMany({ where: { cartId, isSelected: true } });
  },

  /**
   * Đánh dấu đã trừ tồn kho
   * @param tx - Transaction
   * @param orderId - ID đơn hàng
   * @returns Prisma.Order
   */
  setOrderInventoryDeducted(tx: Prisma.TransactionClient, orderId: string) {
    return tx.order.update({
      where: { id: orderId },
      data: { inventoryDeducted: true },
    });
  },

  /**
   * Tìm đơn hàng đầy đủ sau khi tạo
   * @param orderId - ID đơn hàng
   * @returns Prisma.Order | null
   */
  findOrderFullAfterCreate(orderId: string) {
    return prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            variant: {
              include: {
                color: true,
                product: { select: { id: true, name: true, slug: true } },
              },
            },
            size: true,
          },
        },
        statusHistory: true,
        paymentTransactions: { orderBy: { createdAt: "desc" } },
      },
    });
  },

  /**
   * Tìm các sản phẩm trong đơn hàng
   * @param tx - Transaction
   * @param orderId - ID đơn hàng
   * @returns Prisma.OrderItem[]
   */
  findOrderItems(tx: Prisma.TransactionClient, orderId: string) {
    return tx.orderItem.findMany({ where: { orderId } });
  },

  /**
   * Tăng số lượng kích thước biến thể
   * @param tx - Transaction
   * @param variantId - ID biến thể
   * @param sizeId - ID kích thước
   * @param quantity - Số lượng
   * @returns Prisma.VariantSize
   */
  incrementVariantSize(
    tx: Prisma.TransactionClient,
    variantId: string,
    sizeId: string,
    quantity: number,
  ) {
    return tx.variantSize.update({
      where: { variantId_sizeId: { variantId, sizeId } },
      data: { quantity: { increment: quantity } },
    });
  },

  /**
   * Giảm số lượng sử dụng coupon
   * @param tx - Transaction
   * @param couponId - ID coupon
   * @returns Prisma.Coupon
   */
  decrementCouponUses(tx: Prisma.TransactionClient, couponId: string) {
    return tx.coupon.update({
      where: { id: couponId },
      data: { currentUses: { decrement: 1 } },
    });
  },

  /**
   * Reset coupon cho đơn hàng
   * @param tx - Transaction
   * @param userId - ID người dùng
   * @param couponId - ID coupon
   * @returns number
   */
  resetUserCouponsForOrder(
    tx: Prisma.TransactionClient,
    userId: string,
    couponId: string,
  ) {
    return tx.userCoupon.updateMany({
      where: { userId, couponId },
      data: { isUsed: false, usedAt: null },
    });
  },

  /**
   * Cập nhật đơn hàng
   * @param tx - Transaction
   * @param id - ID đơn hàng
   * @param data - Dữ liệu đơn hàng
   * @returns Prisma.Order
   */
  updateOrder(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.OrderUpdateInput,
  ) {
    return tx.order.update({ where: { id }, data });
  },

  /**
   * Cập nhật trạng thái đơn hàng và lưu lịch sử
   * @param orderId - ID đơn hàng
   * @param orderUpdate - Dữ liệu đơn hàng
   * @param history - Lịch sử trạng thái
   * @returns Promise<[Prisma.Order, Prisma.OrderStatusHistory]>
   */
  updateOrderStatusWithHistory(
    orderId: string,
    orderUpdate: Prisma.OrderUpdateInput,
    history: {
      status: OrderStatus;
      note?: string | null;
      updatedById: string;
    },
  ) {
    return prisma.$transaction([
      prisma.order.update({ where: { id: orderId }, data: orderUpdate }),
      prisma.orderStatusHistory.create({
        data: {
          orderId,
          status: history.status,
          note: history.note,
          updatedById: history.updatedById,
        },
      }),
    ]);
  },

  /**
   * Tạo lịch sử trạng thái đơn hàng
   * @param tx - Transaction
   * @param data - Dữ liệu lịch sử trạng thái
   * @returns Prisma.OrderStatusHistory
   */
  createOrderStatusHistory(
    tx: Prisma.TransactionClient,
    data: Prisma.OrderStatusHistoryUncheckedCreateInput,
  ) {
    return tx.orderStatusHistory.create({ data });
  },

  /**
   * Tạo yêu cầu hủy đơn hàng
   * @param tx - Transaction
   * @param data - Dữ liệu yêu cầu hủy đơn hàng
   * @returns Prisma.CancelRequest
   */
  createCancelRequest(
    tx: Prisma.TransactionClient,
    data: Prisma.CancelRequestUncheckedCreateInput,
  ) {
    return tx.cancelRequest.create({ data });
  },

  /**
   * Cập nhật yêu cầu hủy đơn hàng
   * @param tx - Transaction
   * @param id - ID yêu cầu hủy đơn hàng
   * @param data - Dữ liệu yêu cầu hủy đơn hàng
   * @returns Prisma.CancelRequest
   */
  updateCancelRequest(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.CancelRequestUpdateInput,
  ) {
    return tx.cancelRequest.update({ where: { id }, data });
  },

  /**
   * Cập nhật thanh toán và lưch sử thanh toán
   * @param orderId - ID đơn hàng
   * @param paymentUpdate - Dữ liệu thanh toán
   * @param historyData - Dữ liệu lưch sử thanh toán
   * @returns Promise<[Prisma.Order, Prisma.OrderPaymentHistory]>
   */
  updateOrderPaymentAndHistory(
    orderId: string,
    paymentUpdate: Prisma.OrderUpdateInput,
    historyData: Prisma.OrderPaymentHistoryUncheckedCreateInput,
  ) {
    return prisma.$transaction([
      prisma.order.update({ where: { id: orderId }, data: paymentUpdate }),
      prisma.orderPaymentHistory.create({ data: historyData }),
    ]);
  },

  /**
   * Tạo giao dịch thanh toán
   * @param tx - Transaction
   * @param data - Dữ liệu giao dịch thanh toán
   * @returns Prisma.PaymentTransaction
   */
  createPaymentTransaction(
    tx: Prisma.TransactionClient,
    data: Prisma.PaymentTransactionUncheckedCreateInput,
  ) {
    return tx.paymentTransaction.create({ data });
  },

  /**
   * Cập nhật giao dịch thanh toán
   * @param tx - Transaction
   * @param id - ID giao dịch thanh toán
   * @param data - Dữ liệu giao dịch thanh toán
   * @returns Prisma.PaymentTransaction
   */
  updatePaymentTransaction(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.PaymentTransactionUpdateInput,
  ) {
    return tx.paymentTransaction.update({ where: { id }, data });
  },

  /**
   * Tìm giao dịch thanh toán VNPay gần nhất
   * @param orderId - ID đơn hàng
   * @returns Prisma.PaymentTransaction | null
   */
  findLatestPendingVnpayTransaction(orderId: string) {
    return prisma.paymentTransaction.findFirst({
      where: { orderId, gateway: "vnpay", status: "pending" },
      orderBy: { createdAt: "desc" },
    });
  },

  /**
   * Chạy transaction
   * @param fn Function
   * @returns T
   */
  runTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(fn);
  },
};
