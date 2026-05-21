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
   * @returns Danh sách đơn hàng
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
   * @returns Địa chỉ của người dùng
   */
  findAddressForUser(addressId: string, userId: string) {
    return prisma.address.findFirst({ where: { id: addressId, userId } });
  },

  /**
   * Tìm giỏ hàng của người dùng
   * @param userId - ID người dùng
   * @returns Giỏ hàng của người dùng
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
   * @returns Đơn hàng đầu tiên
   */
  findOrderFirst(where: Prisma.OrderWhereInput) {
    return prisma.order.findFirst({ where });
  },

  /**
   * Tìm đơn hàng theo ID
   * @param where - Điều kiện
   * @param isAdmin - Có phải là admin không
   * @returns Đơn hàng đầy đủ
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
   * @returns Yêu cầu hủy đơn hàng
   */
  findCancelRequestByOrderId(orderId: string) {
    return prisma.cancelRequest.findUnique({ where: { orderId } });
  },

  /**
   * Tìm yêu cầu hủy đơn hàng của người dùng
   * @param userId - ID người dùng
   * @returns Danh sách yêu cầu hủy đơn hàng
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
   * @returns Đơn hàng theo ID
   */
  findOrderById(id: string) {
    return prisma.order.findUnique({ where: { id } });
  },

  /**
   * Tìm nhiều yêu cầu hủy đơn hàng
   * @param where - Điều kiện
   * @param skip - Số lượng
   * @param limit - Số lượng
   * @returns Danh sách yêu cầu hủy đơn hàng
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
   * @returns Yêu cầu hủy đơn hàng theo ID
   */
  findCancelRequestById(id: string) {
    return prisma.cancelRequest.findUnique({ where: { id } });
  },

  /**
   * Tìm đơn hàng có thể hoàn trả
   * @param id - ID đơn hàng
   * @param userId - ID người dùng
   * @returns Đơn hàng có thể hoàn trả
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
   * @returns Kích thước biến thể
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
   * @returns Đơn hàng đã tạo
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
   * @returns Kích thước biến thể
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
   * @returns Coupon đã tăng số lượng sử dụng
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
   * @returns User coupon đã đánh dấu sử dụng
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
   * @returns Số lượng sản phẩm đã xóa
   */
  deleteSelectedCartItems(tx: Prisma.TransactionClient, cartId: string) {
    return tx.cartItem.deleteMany({ where: { cartId, isSelected: true } });
  },

  /**
   * Đánh dấu đã trừ tồn kho
   * @param tx - Transaction
   * @param orderId - ID đơn hàng
   * @returns Đơn hàng đã đánh dấu đã trừ tồn kho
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
   * @returns Đơn hàng đầy đủ sau khi tạo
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
   * @returns Danh sách sản phẩm trong đơn hàng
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
   * @returns Kích thước biến thể đã tăng số lượng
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
   * @returns Coupon đã giảm số lượng sử dụng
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
   * @returns Số lượng user coupon đã đặt lại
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
   * @returns Đơn hàng đã cập nhật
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
   * @returns Đơn hàng và lịch sử trạng thái đã cập nhật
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
   * @returns Lịch sử trạng thái đơn hàng đã tạo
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
   * @returns Yêu cầu hủy đơn hàng đã tạo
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
   * @returns Yêu cầu hủy đơn hàng đã cập nhật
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
   * @returns Đơn hàng và lưch sử thanh toán đã cập nhật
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
   * @returns Giao dịch thanh toán đã tạo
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
   * @returns Giao dịch thanh toán đã cập nhật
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
   * @returns Giao dịch thanh toán VNPay gần nhất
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
   * @returns Kết quả của transaction
   */
  runTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(fn);
  },
};
