import type { OrderStatus, PaymentStatus, Prisma, ShippingStatus } from "@prisma/client";
import { AppError } from "../../exceptions/app-error";
import { orderRepository } from "../../repository/order.repository";
import { generateOrderCode } from "../../common/utils/order-code";
import { applyCouponDiscount } from "./order-coupon.util";
import { buildVnpayPaymentUrl, verifyVnpaySecureHash } from "./vnpay.service";
import {
  assertCanAdminConfirmOrder,
  assertOrderStatusTransition,
  assertPaymentStatusTransition,
  assertShippingStatusTransition,
  paymentStatusForDelivered,
} from "../../domain/order/order-status-transitions";
import { attachOrderApiAliases, paymentSummaryFromOrder } from "../../dto/order/order.mapper";

type Role = "admin" | "user" | string;

function mapPublicOrder<T extends { status: string; shippingStatus?: string }>(row: T) {
  const aliased = attachOrderApiAliases(row);
  return {
    ...aliased,
    payment: paymentSummaryFromOrder(row as Parameters<typeof paymentSummaryFromOrder>[0]),
  };
}

/**
 * Apply a VNPAY result that has already passed secure hash verification.
 * Used by both return URL and IPN so behaviour stays consistent (checksum is the trust boundary).
 */
async function applyVerifiedVnpayResult(query: Record<string, string>): Promise<{
  orderId: string | undefined;
  isSuccess: boolean;
  message: string;
}> {
  const orderId = query.vnp_TxnRef;
  const responseCode = query.vnp_ResponseCode;
  const transactionNo = query.vnp_TransactionNo ?? null;
  const amountCents = parseInt(query.vnp_Amount ?? "0", 10);
  const amount = amountCents / 100;

  if (!orderId) {
    return { orderId: undefined, isSuccess: false, message: "Missing txn ref" };
  }

  const order = await orderRepository.findOrderById(orderId);
  if (!order) {
    return { orderId, isSuccess: false, message: "Order not found" };
  }

  if (order.paymentMethod !== "vnpay") {
    return { orderId, isSuccess: false, message: "Not a VNPAY order" };
  }

  const expected = Number(order.totalAfterDiscountAndShipping);
  if (!Number.isFinite(amount) || Math.round(amount) !== Math.round(expected)) {
    return { orderId, isSuccess: false, message: "Amount mismatch" };
  }

  const isGatewaySuccess = responseCode === "00";

  if (order.paymentStatus === "paid" && isGatewaySuccess) {
    return { orderId, isSuccess: true, message: "Already confirmed" };
  }
  if (order.paymentStatus === "paid" && !isGatewaySuccess) {
    return { orderId, isSuccess: true, message: "Already paid" };
  }
  if (order.paymentStatus === "failed" && !isGatewaySuccess && order.status === "cancelled") {
    return { orderId, isSuccess: false, message: "Already recorded" };
  }

  await orderRepository.runTransaction(async (tx) => {
    const fresh = await tx.order.findUnique({ where: { id: orderId } });
    if (!fresh) return;
    if (isGatewaySuccess && fresh.paymentStatus === "paid") return;
    if (!isGatewaySuccess && fresh.paymentStatus === "failed") return;

    const pendingTx = await tx.paymentTransaction.findFirst({
      where: { orderId, gateway: "vnpay", status: "pending" },
      orderBy: { createdAt: "desc" },
    });

    const txStatus = isGatewaySuccess ? "succeeded" : "failed";
    const payStatus: PaymentStatus = isGatewaySuccess ? "paid" : "failed";
    const ordStatus: OrderStatus = isGatewaySuccess ? "confirmed" : "cancelled";

    if (pendingTx) {
      await tx.paymentTransaction.update({
        where: { id: pendingTx.id },
        data: {
          status: txStatus,
          transactionNo,
          responseCode: responseCode ?? null,
          rawResponse: query as unknown as Prisma.InputJsonValue,
        },
      });
    } else {
      await tx.paymentTransaction.create({
        data: {
          orderId,
          gateway: "vnpay",
          amount: fresh.totalAfterDiscountAndShipping,
          status: txStatus,
          transactionNo,
          responseCode: responseCode ?? null,
          rawResponse: query as unknown as Prisma.InputJsonValue,
        },
      });
    }

    if (isGatewaySuccess) {
      assertPaymentStatusTransition(fresh.paymentStatus, "paid");
      assertOrderStatusTransition(fresh.status, "confirmed");
      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: "paid",
          status: "confirmed",
          paymentTransactionId: transactionNo,
          paidAt: new Date(),
          confirmedAt: fresh.confirmedAt ?? new Date(),
        },
      });
    } else {
      assertPaymentStatusTransition(fresh.paymentStatus, "failed");
      assertOrderStatusTransition(fresh.status, "cancelled");
      await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: "failed",
          status: "cancelled",
          paymentTransactionId: transactionNo,
          cancelledAt: new Date(),
        },
      });
    }

    await tx.orderPaymentHistory.create({
      data: {
        orderId,
        status: payStatus,
        transactionId: transactionNo,
        amount,
        method: "vnpay",
        responseData: query as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        status: ordStatus,
        note: isGatewaySuccess ? "VNPAY payment succeeded" : `VNPAY failed: ${responseCode}`,
      },
    });
  });

  return {
    orderId,
    isSuccess: isGatewaySuccess,
    message: isGatewaySuccess ? "Paid" : "Failed",
  };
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

      if (paymentMethod === "vnpay") {
        await orderRepository.createPaymentTransaction(tx, {
          orderId: created.id,
          gateway: "vnpay",
          amount: total,
          status: "pending",
        });
      }

      return created;
    });

    const fullOrder = await orderRepository.findOrderFullAfterCreate(newOrder.id);
    if (!fullOrder) throw new AppError("Order not found after create", 500);

    const publicOrder = mapPublicOrder(fullOrder);

    if (paymentMethod === "vnpay") {
      const paymentUrl = buildVnpayPaymentUrl(
        fullOrder.id,
        Number(fullOrder.totalAfterDiscountAndShipping),
        fullOrder.code,
        clientIp,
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
      throw new AppError("Cannot cancel while shipment is in transit or delivered", 400);
    }

    if (order.status === "pending") {
      if (order.paymentMethod === "vnpay" && order.paymentStatus === "paid") {
        throw new AppError("Paid VNPAY order cannot be self-cancelled here", 400);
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

  /**
   * Legacy single endpoint — maps to the split lifecycle APIs so older clients keep working.
   */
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
        if (fresh.shippingStatus === "shipping" && fresh.status === "shipping") {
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

  /** Shop accepts COD (unpaid ok) or acknowledges a paid VNPAY order for fulfillment. */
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
          status: next === "shipping" && order.status === "confirmed" ? "shipping" : order.status,
          note: `Shipping → ${next}${note ? `: ${note}` : ""}`,
          updatedById: adminUserId,
        },
      });
    });
  },

  /** Successful delivery: carrier state + COD collection + order closure. */
  async markDelivered(orderId: string, adminUserId: string, note?: string) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError("Order not found", 404);
    if (order.status === "cancelled" || order.status === "completed") {
      throw new AppError("Invalid order state", 400);
    }
    assertShippingStatusTransition(order.shippingStatus, "delivered");
    assertOrderStatusTransition(order.status, "completed");
    const nextPay = paymentStatusForDelivered(
      order.paymentMethod,
      order.paymentStatus,
    );
    assertPaymentStatusTransition(order.paymentStatus, nextPay);

    await orderRepository.runTransaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: {
          status: "completed",
          shippingStatus: "delivered",
          paymentStatus: nextPay,
          deliveredAt: new Date(),
          paidAt:
            order.paymentMethod === "cod"
              ? new Date()
              : (order.paidAt ?? new Date()),
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: "completed",
          note: note ?? "Delivered",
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

  /** Delivery could not complete — COD not collected; order voided. */
  async markDeliveryFailed(orderId: string, adminUserId: string, note?: string) {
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

  /** Admin refund marker (no gateway call) — use when money is returned offline. */
  async refundOrder(orderId: string, adminUserId: string, partial: boolean, note?: string) {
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

  async buildRepayPaymentUrl(orderId: string, userId: string, clientIp?: string) {
    const order = await orderRepository.findOrderEligibleForRepay(
      orderId,
      userId,
    );
    if (!order) {
      throw new AppError("Order not found or not eligible for repayment", 404);
    }

    await orderRepository.runTransaction(async (tx) => {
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

      await orderRepository.createPaymentTransaction(tx, {
        orderId,
        gateway: "vnpay",
        amount: order.totalAfterDiscountAndShipping,
        status: "pending",
      });
    });

    const refreshed = await orderRepository.findOrderById(orderId);
    if (!refreshed) throw new AppError("Order not found", 404);
    return buildVnpayPaymentUrl(
      refreshed.id,
      Number(refreshed.totalAfterDiscountAndShipping),
      refreshed.code,
      clientIp,
    );
  },

  /** VNPAY return URL — verifies checksum then applies same handler as IPN. */
  async handleVnpayCallback(query: Record<string, string>) {
    if (!verifyVnpaySecureHash(query)) {
      const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
      return {
        redirectUrl: `${clientUrl}/orders?payment=invalid`,
      };
    }
    const { orderId, isSuccess } = await applyVerifiedVnpayResult(query);
    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const redirectUrl = `${clientUrl}/orders/${orderId ?? ""}?payment=${isSuccess ? "success" : "failed"}`;
    return { redirectUrl };
  },

  async handleVnpayIpn(
    query: Record<string, string>,
  ): Promise<{ rspCode: string; message: string }> {
    if (!verifyVnpaySecureHash(query)) {
      return { rspCode: "97", message: "Invalid signature" };
    }

    const orderId = query.vnp_TxnRef;
    const order = orderId ? await orderRepository.findOrderById(orderId) : null;
    if (!order) return { rspCode: "01", message: "Order not found" };
    if (order.paymentStatus === "paid" && query.vnp_ResponseCode === "00") {
      return { rspCode: "02", message: "Order already paid" };
    }

    await applyVerifiedVnpayResult(query);
    return { rspCode: "00", message: "Confirm Success" };
  },
};
