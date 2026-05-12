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

  countOrders(where: Prisma.OrderWhereInput) {
    return prisma.order.count({ where });
  },

  findAddressForUser(addressId: string, userId: string) {
    return prisma.address.findFirst({ where: { id: addressId, userId } });
  },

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

  findActiveCouponByCode(code: string, now: Date) {
    return prisma.coupon.findFirst({
      where: {
        code,
        status: "active",
        startDate: { lte: now },
        endDate: { gte: now },
      },
    });
  },

  findUserCoupon(userId: string, couponId: string) {
    return prisma.userCoupon.findUnique({
      where: { userId_couponId: { userId, couponId } },
    });
  },

  findUserCouponTx(
    tx: Prisma.TransactionClient,
    userId: string,
    couponId: string,
  ) {
    return tx.userCoupon.findUnique({
      where: { userId_couponId: { userId, couponId } },
    });
  },

  findOrderFirst(where: Prisma.OrderWhereInput) {
    return prisma.order.findFirst({ where });
  },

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

  findCancelRequestByOrderId(orderId: string) {
    return prisma.cancelRequest.findUnique({ where: { orderId } });
  },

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

  findOrderById(id: string) {
    return prisma.order.findUnique({ where: { id } });
  },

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

  countCancelRequests(where: Prisma.CancelRequestWhereInput) {
    return prisma.cancelRequest.count({ where });
  },

  findCancelRequestById(id: string) {
    return prisma.cancelRequest.findUnique({ where: { id } });
  },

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

  findVariantSize(
    tx: Prisma.TransactionClient,
    variantId: string,
    sizeId: string,
  ) {
    return tx.variantSize.findUnique({
      where: { variantId_sizeId: { variantId, sizeId } },
    });
  },

  createOrderInTransaction(
    tx: Prisma.TransactionClient,
    data: Prisma.OrderUncheckedCreateInput,
  ) {
    return tx.order.create({
      data,
      include: { items: true },
    });
  },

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

  incrementCouponUses(tx: Prisma.TransactionClient, couponId: string) {
    return tx.coupon.update({
      where: { id: couponId },
      data: { currentUses: { increment: 1 } },
    });
  },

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

  deleteSelectedCartItems(tx: Prisma.TransactionClient, cartId: string) {
    return tx.cartItem.deleteMany({ where: { cartId, isSelected: true } });
  },

  setOrderInventoryDeducted(tx: Prisma.TransactionClient, orderId: string) {
    return tx.order.update({
      where: { id: orderId },
      data: { inventoryDeducted: true },
    });
  },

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

  findOrderItems(tx: Prisma.TransactionClient, orderId: string) {
    return tx.orderItem.findMany({ where: { orderId } });
  },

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

  decrementCouponUses(tx: Prisma.TransactionClient, couponId: string) {
    return tx.coupon.update({
      where: { id: couponId },
      data: { currentUses: { decrement: 1 } },
    });
  },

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

  updateOrder(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.OrderUpdateInput,
  ) {
    return tx.order.update({ where: { id }, data });
  },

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

  createOrderStatusHistory(
    tx: Prisma.TransactionClient,
    data: Prisma.OrderStatusHistoryUncheckedCreateInput,
  ) {
    return tx.orderStatusHistory.create({ data });
  },

  createCancelRequest(
    tx: Prisma.TransactionClient,
    data: Prisma.CancelRequestUncheckedCreateInput,
  ) {
    return tx.cancelRequest.create({ data });
  },

  updateCancelRequest(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.CancelRequestUpdateInput,
  ) {
    return tx.cancelRequest.update({ where: { id }, data });
  },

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

  createPaymentTransaction(
    tx: Prisma.TransactionClient,
    data: Prisma.PaymentTransactionUncheckedCreateInput,
  ) {
    return tx.paymentTransaction.create({ data });
  },

  updatePaymentTransaction(
    tx: Prisma.TransactionClient,
    id: string,
    data: Prisma.PaymentTransactionUpdateInput,
  ) {
    return tx.paymentTransaction.update({ where: { id }, data });
  },

  findLatestPendingVnpayTransaction(orderId: string) {
    return prisma.paymentTransaction.findFirst({
      where: { orderId, gateway: "vnpay", status: "pending" },
      orderBy: { createdAt: "desc" },
    });
  },

  runTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
    return prisma.$transaction(fn);
  },
};
