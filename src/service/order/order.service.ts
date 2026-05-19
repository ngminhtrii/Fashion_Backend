import type {
  OrderStatus,
  PaymentStatus,
  Prisma,
  ShippingStatus,
} from "@prisma/client";
import { AppError } from "../../exceptions/app-error";
import { orderRepository } from "../../repository/order.repository";
import { generateOrderCode } from "../../common/utils/order-code";
import { applyCouponDiscount } from "./order-coupon.util";
import { paymentService } from "../../modules/payment/payment.service";
import {
  assertCanAdminConfirmOrder,
  assertOrderStatusTransition,
  assertPaymentStatusTransition,
  assertShippingStatusTransition,
  paymentStatusForDelivered,
} from "../../domain/order/order-status-transitions";
import { paymentSummaryFromOrder } from "../../dto/order/order.mapper";

type Role = "admin" | "user" | string;

function mapPublicOrder<T extends { status: string; shippingStatus?: string }>(
  row: T,
) {
  const payment = paymentSummaryFromOrder(
    row as Parameters<typeof paymentSummaryFromOrder>[0],
  );
  const out = { ...(row as Record<string, unknown>) };
  delete out.paymentMethod;
  delete out.paymentStatus;
  delete out.paymentTransactionId;
  delete out.paidAt;
  return { ...out, payment };
}

export const orderService = {
  async listOrders(params: {
    userId: string;
    role: Role;
    skip: number;
    limit: number;
    status?: string;
    paymentStatus?: string;
    shippingStatus?: string;
    search?: string;
  }) {
    const isAdmin = params.role === "admin";
    const where: Prisma.OrderWhereInput = {};
    if (!isAdmin) where.userId = params.userId;
    if (params.status) where.status = params.status as OrderStatus;
    if (params.paymentStatus === "not_paid") {
      where.paymentStatus = { in: ["unpaid", "pending"] };
    } else if (params.paymentStatus) {
      where.paymentStatus = params.paymentStatus as PaymentStatus;
    }
    if (params.shippingStatus) {
      where.shippingStatus = params.shippingStatus as ShippingStatus;
    }
    if (params.search && isAdmin) {
      const q = params.search.trim();
      if (q) {
        where.OR = [
          { code: { contains: q, mode: "insensitive" } },
          { user: { name: { contains: q, mode: "insensitive" } } },
          { user: { email: { contains: q, mode: "insensitive" } } },
          { shippingPhone: { contains: q, mode: "insensitive" } },
        ];
      }
    }

    const [orders, total] = await Promise.all([
      orderRepository.findManyOrders(where, params.skip, params.limit, isAdmin),
      orderRepository.countOrders(where),
    ]);
    return {
      orders: orders.map((o) => mapPublicOrder(o)),
      total,
    };
  },

  async createOrder(
    userId: string,
    body: {
      addressId: string;
      paymentMethod: "cod" | "vnpay";
      note?: string;
      couponCode?: string;
    },
    clientIp?: string,
  ) {
    const { addressId, paymentMethod, note, couponCode } = body;

    const address = await orderRepository.findAddressForUser(addressId, userId);
    if (!address) throw new AppError("Address not found", 404);

    const cart = await orderRepository.findCartWithSelectedItems(userId);
    if (!cart || cart.items.length === 0) {
      throw new AppError("No selected items in cart", 400);
    }

    const subTotal = cart.items.reduce(
      (acc: number, item: (typeof cart.items)[number]) =>
        acc + Number(item.price) * item.quantity,
      0,
    );
    const shippingFee = 30000;
    let discount = 0;
    let couponData: Awaited<
      ReturnType<typeof orderRepository.findActiveCouponByCode>
    > = null;

    if (couponCode) {
      const coupon = await orderRepository.findActiveCouponByCode(
        couponCode,
        new Date(),
      );
      if (!coupon) throw new AppError("Invalid or expired coupon", 400);
      if (Number(coupon.minOrderValue) > subTotal) {
        throw new AppError(
          `Minimum order value is ${coupon.minOrderValue}`,
          400,
        );
      }
      if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
        throw new AppError("Coupon has reached its usage limit", 400);
      }

      const userCoupon = await orderRepository.findUserCoupon(
        userId,
        coupon.id,
      );
      if (userCoupon?.isUsed)
        throw new AppError("You have already used this coupon", 400);

      discount = applyCouponDiscount(subTotal, coupon);
      couponData = coupon;
    }

    const total = subTotal + shippingFee - discount;
    const code = generateOrderCode();

    const paymentStatusOnCreate: PaymentStatus =
      paymentMethod === "cod" ? "unpaid" : "pending";

    const newOrder = await orderRepository.runTransaction(async (tx) => {
      for (const item of cart.items) {
        const variantSize = await orderRepository.findVariantSize(
          tx,
          item.variantId,
          item.sizeId,
        );
        if (!variantSize || variantSize.quantity < item.quantity) {
          throw new AppError(`Insufficient stock for ${item.productName}`, 400);
        }
      }

      const created = await orderRepository.createOrderInTransaction(tx, {
        code,
        userId,
        shippingName: address.name,
        shippingPhone: address.phone,
        shippingProvince: address.province,
        shippingDistrict: address.district,
        shippingWard: address.ward,
        shippingDetail: address.detail,
        note,
        subTotal,
        shippingFee,
        discount,
        totalAfterDiscountAndShipping: total,
        paymentMethod,
        paymentStatus: paymentStatusOnCreate,
        shippingStatus: "pending",
        couponId: couponData?.id,
        couponCode: couponData?.code,
        couponType: couponData?.type,
        couponValue: couponData?.value,
        couponMaxDiscount: couponData?.maxDiscount,
        items: {
          create: cart.items.map((item: (typeof cart.items)[number]) => ({
            variantId: item.variantId,
            sizeId: item.sizeId,
            productName: item.productName,
            quantity: item.quantity,
            price: item.price,
            image: item.image,
          })),
        },
        statusHistory: {
          create: {
            status: "pending",
            note: "Order placed",
            updatedById: userId,
          },
        },
        paymentHistory: {
          create: { status: paymentStatusOnCreate, method: paymentMethod },
        },
      });

      for (const item of cart.items) {
        await orderRepository.decrementVariantSize(
          tx,
          item.variantId,
          item.sizeId,
          item.quantity,
        );
      }

      if (couponData) {
        await orderRepository.incrementCouponUses(tx, couponData.id);
        const userCoupon = await orderRepository.findUserCouponTx(
          tx,
          userId,
          couponData.id,
        );
        if (userCoupon) {
          await orderRepository.markUserCouponUsed(tx, userId, couponData.id);
        }
      }

      await orderRepository.deleteSelectedCartItems(tx, cart.id);
      await orderRepository.setOrderInventoryDeducted(tx, created.id);

      let vnpayTxnRef: string | undefined;
      if (paymentMethod === "vnpay") {
        vnpayTxnRef = await paymentService.createPendingVnpayTransactionInTx(
          tx,
          created.id,
          total,
        );
      }

      return { order: created, vnpayTxnRef };
    });

    const createdOrder = newOrder.order;
    const vnpayTxnRef = newOrder.vnpayTxnRef;

    const fullOrder = await orderRepository.findOrderFullAfterCreate(
      createdOrder.id,
    );
    if (!fullOrder) throw new AppError("Order not found after create", 500);

    const publicOrder = mapPublicOrder(fullOrder);

    if (paymentMethod === "vnpay" && vnpayTxnRef) {
      const paymentUrl = await paymentService.createVnpayPaymentUrlForOrder(
        fullOrder.id,
        Number(fullOrder.totalAfterDiscountAndShipping),
        fullOrder.code,
        clientIp,
        vnpayTxnRef,
      );
      return { order: publicOrder, paymentUrl };
    }

    return { order: publicOrder, paymentUrl: undefined as string | undefined };
  },

  async getOrderById(orderId: string, userId: string, role: Role) {
    const isAdmin = role === "admin";
    const where: Prisma.OrderWhereInput = {
      id: orderId,
      ...(isAdmin ? {} : { userId }),
    };
    const order = await orderRepository.findOrderByIdForDetail(where, isAdmin);
    if (!order) throw new AppError("Order not found", 404);
    return mapPublicOrder(order);
  },

  async cancelOrder(orderId: string, userId: string, reason: string) {
    const order = await orderRepository.findOrderFirst({ id: orderId, userId });
    if (!order) throw new AppError("Order not found", 404);
    if (order.status === "cancelled")
      throw new AppError("Order already cancelled", 400);
    if (order.status === "completed" || order.status === "refunded") {
      throw new AppError("Cannot cancel a completed order", 400);
    }
    if (
      order.shippingStatus === "shipping" ||
      order.shippingStatus === "delivered"
    ) {
      throw new AppError(
        "Cannot cancel while shipment is in transit or delivered",
        400,
      );
    }

    if (order.status === "pending") {
      if (order.paymentMethod === "vnpay" && order.paymentStatus === "paid") {
        throw new AppError(
          "Paid VNPAY order cannot be self-cancelled here",
          400,
        );
      }
      await orderRepository.runTransaction(async (tx) => {
        await orderRepository.updateOrder(tx, orderId, {
          status: "cancelled",
          cancelReason: reason,
          cancelledAt: new Date(),
        });
        await orderRepository.createOrderStatusHistory(tx, {
          orderId,
          status: "cancelled",
          note: reason,
          updatedById: userId,
        });

        if (order.inventoryDeducted) {
          const items = await orderRepository.findOrderItems(tx, orderId);
          for (const item of items) {
            await orderRepository.incrementVariantSize(
              tx,
              item.variantId,
              item.sizeId,
              item.quantity,
            );
          }
        }

        if (order.couponId) {
          await orderRepository.decrementCouponUses(tx, order.couponId);
          await orderRepository.resetUserCouponsForOrder(
            tx,
            userId,
            order.couponId,
          );
        }
      });
      return { type: "cancelled" as const, data: null };
    }

    if (order.status === "confirmed") {
      const existingRequest =
        await orderRepository.findCancelRequestByOrderId(orderId);
      if (existingRequest)
        throw new AppError("Cancel request already submitted", 409);

      const request = await orderRepository.runTransaction(async (tx) => {
        const req = await orderRepository.createCancelRequest(tx, {
          orderId,
          userId,
          reason,
        });
        await orderRepository.updateOrder(tx, orderId, {
          hasCancelRequest: true,
        });
        return req;
      });
      return { type: "request_submitted" as const, data: request };
    }

    throw new AppError("Cannot cancel this order", 400);
  },

  async listUserCancelRequests(userId: string) {
    return orderRepository.findUserCancelRequests(userId);
  },

  async updateOrderStatus(
    orderId: string,
    adminUserId: string,
    status: "confirmed" | "shipping" | "delivered",
    note?: string,
  ) {
    if (status === "confirmed") {
      await orderService.confirmOrder(orderId, adminUserId, note);
      return;
    }
    if (status === "shipping") {
      const order = await orderRepository.findOrderById(orderId);
      if (!order) throw new AppError("Order not found", 404);
      await orderRepository.runTransaction(async (tx) => {
        const fresh = await tx.order.findUnique({ where: { id: orderId } });
        if (!fresh) return;
        if (
          fresh.shippingStatus === "shipping" &&
          fresh.status === "shipping"
        ) {
          return;
        }
        if (fresh.shippingStatus !== "shipping") {
          assertShippingStatusTransition(fresh.shippingStatus, "shipping");
        }
        const data: Prisma.OrderUpdateInput = {
          shippingStatus: "shipping",
          shippingAt: new Date(),
        };
        if (fresh.status === "confirmed") {
          assertOrderStatusTransition("confirmed", "shipping");
          data.status = "shipping";
        }
        await tx.order.update({ where: { id: orderId }, data });
        await tx.orderStatusHistory.create({
          data: {
            orderId,
            status: fresh.status === "confirmed" ? "shipping" : fresh.status,
            note: note ?? "Out for delivery",
            updatedById: adminUserId,
          },
        });
      });
      return;
    }
    await orderService.markDelivered(orderId, adminUserId, note);
  },

  async confirmOrder(orderId: string, adminUserId: string, note?: string) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError("Order not found", 404);
    assertCanAdminConfirmOrder({
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      orderStatus: order.status,
    });
    assertOrderStatusTransition(order.status, "confirmed");
    await orderRepository.updateOrderStatusWithHistory(
      orderId,
      { status: "confirmed", confirmedAt: new Date() },
      { status: "confirmed", note, updatedById: adminUserId },
    );
  },

  async updateShippingStatus(
    orderId: string,
    adminUserId: string,
    next: ShippingStatus,
    note?: string,
  ) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError("Order not found", 404);
    if (order.status === "cancelled" || order.status === "completed") {
      throw new AppError("Cannot change shipping for terminal orders", 400);
    }
    assertShippingStatusTransition(order.shippingStatus, next);
    await orderRepository.runTransaction(async (tx) => {
      const data: Prisma.OrderUpdateInput = { shippingStatus: next };
      if (next === "shipping" && order.status === "confirmed") {
        assertOrderStatusTransition("confirmed", "shipping");
        data.status = "shipping";
        data.shippingAt = new Date();
      }
      await tx.order.update({
        where: { id: orderId },
        data,
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status:
            next === "shipping" && order.status === "confirmed"
              ? "shipping"
              : order.status,
          note: `Shipping → ${next}${note ? `: ${note}` : ""}`,
          updatedById: adminUserId,
        },
      });
    });
  },

  async markDelivered(orderId: string, adminUserId: string, note?: string) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError("Order not found", 404);
    if (order.status === "cancelled" || order.status === "completed") {
      throw new AppError("Invalid order state", 400);
    }
    const shippingReady =
      order.shippingStatus === "shipping" ||
      order.shippingStatus === "delivered" ||
      (order.status === "shipping" &&
        (order.shippingStatus === "pending" ||
          order.shippingStatus === "packing"));
    if (!shippingReady) {
      assertShippingStatusTransition(order.shippingStatus, "delivered");
    }
    assertOrderStatusTransition(order.status, "completed");
    const nextPay = paymentStatusForDelivered(
      order.paymentMethod,
      order.paymentStatus,
    );
    assertPaymentStatusTransition(order.paymentStatus, nextPay);
    const paymentStatusChanged = order.paymentStatus !== nextPay;

    await orderRepository.runTransaction(async (tx) => {
      const orderUpdate: Prisma.OrderUpdateInput = {
        status: "completed",
        shippingStatus: "delivered",
        deliveredAt: new Date(),
      };
      if (paymentStatusChanged) {
        orderUpdate.paymentStatus = nextPay;
        if (order.paymentMethod === "cod") {
          orderUpdate.paidAt = new Date();
        }
      }
      await tx.order.update({
        where: { id: orderId },
        data: orderUpdate,
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: "completed",
          note: note ?? "Delivered",
          updatedById: adminUserId,
        },
      });
      if (paymentStatusChanged) {
        await tx.orderPaymentHistory.create({
          data: {
            orderId,
            status: nextPay,
            method: order.paymentMethod,
            amount: order.totalAfterDiscountAndShipping,
          },
        });
      }
    });
  },

  async markDeliveryFailed(
    orderId: string,
    adminUserId: string,
    note?: string,
  ) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError("Order not found", 404);
    if (order.paymentMethod === "vnpay" && order.paymentStatus === "paid") {
      throw new AppError(
        "Paid VNPAY orders cannot be marked delivery-failed here; use refund flow",
        400,
      );
    }
    assertShippingStatusTransition(order.shippingStatus, "delivery_failed");
    assertOrderStatusTransition(order.status, "cancelled");
    await orderRepository.runTransaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: {
          shippingStatus: "delivery_failed",
          status: "cancelled",
          paymentStatus:
            order.paymentMethod === "cod" ? "unpaid" : order.paymentStatus,
          cancelledAt: new Date(),
          cancelReason: note ?? "Delivery failed",
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: "cancelled",
          note: note ?? "Delivery failed",
          updatedById: adminUserId,
        },
      });
      if (order.inventoryDeducted) {
        const items = await orderRepository.findOrderItems(tx, orderId);
        for (const item of items) {
          await orderRepository.incrementVariantSize(
            tx,
            item.variantId,
            item.sizeId,
            item.quantity,
          );
        }
      }
      if (order.couponId) {
        await orderRepository.decrementCouponUses(tx, order.couponId);
      }
    });
  },

  async refundOrder(
    orderId: string,
    adminUserId: string,
    partial: boolean,
    note?: string,
  ) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError("Order not found", 404);
    if (order.paymentStatus !== "paid") {
      throw new AppError("Only paid orders can be refunded", 400);
    }
    const nextPay: PaymentStatus = partial ? "partial_refund" : "refunded";
    assertPaymentStatusTransition(order.paymentStatus, nextPay);
    const nextOrder: OrderStatus = "refunded";
    assertOrderStatusTransition(order.status, nextOrder);

    await orderRepository.runTransaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: nextPay,
          status: nextOrder,
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: nextOrder,
          note: note ?? `Refund (${partial ? "partial" : "full"})`,
          updatedById: adminUserId,
        },
      });
      await tx.orderPaymentHistory.create({
        data: {
          orderId,
          status: nextPay,
          method: order.paymentMethod,
          amount: order.totalAfterDiscountAndShipping,
        },
      });
    });
  },

  async listAdminCancelRequests(params: {
    skip: number;
    limit: number;
    status?: string;
  }) {
    const where: Prisma.CancelRequestWhereInput = {};
    if (params.status) {
      where.status =
        params.status as import("@prisma/client").CancelRequestStatus;
    }
    const [requests, total] = await Promise.all([
      orderRepository.findManyCancelRequests(where, params.skip, params.limit),
      orderRepository.countCancelRequests(where),
    ]);
    return { requests, total };
  },

  async processCancelRequest(
    requestId: string,
    adminUserId: string,
    body: { status: "approved" | "rejected"; adminResponse?: string },
  ) {
    const { status, adminResponse } = body;

    const cancelReq = await orderRepository.findCancelRequestById(requestId);
    if (!cancelReq) throw new AppError("Cancel request not found", 404);
    if (cancelReq.status !== "pending") {
      throw new AppError("Request already processed", 400);
    }

    const order = await orderRepository.findOrderById(cancelReq.orderId);
    if (!order) throw new AppError("Order not found", 404);

    await orderRepository.runTransaction(async (tx) => {
      await orderRepository.updateCancelRequest(tx, requestId, {
        status,
        adminResponse,
        resolvedAt: new Date(),
      });

      if (status === "approved") {
        const wasPaid = order.paymentStatus === "paid";
        if (wasPaid) {
          assertPaymentStatusTransition(order.paymentStatus, "refunded");
        }
        assertOrderStatusTransition(order.status, "cancelled");
        await orderRepository.updateOrder(tx, cancelReq.orderId, {
          status: "cancelled",
          cancelReason: cancelReq.reason,
          cancelledAt: new Date(),
          hasCancelRequest: false,
          ...(wasPaid && { paymentStatus: "refunded" }),
        });

        await orderRepository.createOrderStatusHistory(tx, {
          orderId: cancelReq.orderId,
          status: "cancelled",
          note: `Cancel request approved: ${adminResponse ?? ""}`,
          updatedById: adminUserId,
        });

        if (wasPaid) {
          await tx.orderPaymentHistory.create({
            data: {
              orderId: cancelReq.orderId,
              status: "refunded",
              method: order.paymentMethod,
              amount: order.totalAfterDiscountAndShipping,
            },
          });
        }

        if (order.inventoryDeducted) {
          const items = await orderRepository.findOrderItems(
            tx,
            cancelReq.orderId,
          );
          for (const item of items) {
            await orderRepository.incrementVariantSize(
              tx,
              item.variantId,
              item.sizeId,
              item.quantity,
            );
          }
        }

        if (order.couponId) {
          await orderRepository.decrementCouponUses(tx, order.couponId);
        }
      } else {
        await orderRepository.updateOrder(tx, cancelReq.orderId, {
          hasCancelRequest: false,
        });
      }
    });

    return status;
  },

  async buildRepayPaymentUrl(
    orderId: string,
    userId: string,
    clientIp?: string,
  ) {
    const order = await orderRepository.findOrderEligibleForRepay(
      orderId,
      userId,
    );
    if (!order) {
      throw new AppError("Order not found or not eligible for repayment", 404);
    }

    const txnRef = await orderRepository.runTransaction(async (tx) => {
      const fresh = await tx.order.findUnique({ where: { id: orderId } });
      if (!fresh) throw new AppError("Order not found", 404);
      if (fresh.paymentStatus === "failed") {
        assertPaymentStatusTransition(fresh.paymentStatus, "pending");
      }

      if (fresh.paymentStatus === "failed" || fresh.status === "cancelled") {
        await tx.order.update({
          where: { id: orderId },
          data: {
            status: "pending",
            paymentStatus: "pending",
            cancelledAt: null,
            cancelReason: null,
          },
        });
      }

      return paymentService.createPendingVnpayTransactionInTx(
        tx,
        orderId,
        order.totalAfterDiscountAndShipping,
      );
    });

    const refreshed = await orderRepository.findOrderById(orderId);
    if (!refreshed) throw new AppError("Order not found", 404);
    return paymentService.createVnpayPaymentUrlForOrder(
      refreshed.id,
      Number(refreshed.totalAfterDiscountAndShipping),
      refreshed.code,
      clientIp,
      txnRef,
    );
  },
};
