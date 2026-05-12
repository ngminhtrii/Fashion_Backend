import type { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import { AppError } from "../../exceptions/app-error";
import { orderRepository } from "../../repository/order.repository";
import { generateOrderCode } from "../../common/utils/order-code";
import { applyCouponDiscount } from "./order-coupon.util";
import { buildVnpayPaymentUrl, verifyVnpaySecureHash } from "./vnpay.service";

type Role = "admin" | "user" | string;

export const orderService = {
  async listOrders(params: {
    userId: string;
    role: Role;
    skip: number;
    limit: number;
    status?: string;
    paymentStatus?: string;
    search?: string;
  }) {
    const isAdmin = params.role === "admin";
    const where: Prisma.OrderWhereInput = {};
    if (!isAdmin) where.userId = params.userId;
    if (params.status) where.status = params.status as OrderStatus;
    if (params.paymentStatus) {
      where.paymentStatus = params.paymentStatus as PaymentStatus;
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
    return { orders, total };
  },

  async createOrder(
    userId: string,
    body: {
      addressId: string;
      paymentMethod: "cod" | "vnpay";
      note?: string;
      couponCode?: string;
    },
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
          create: { status: "pending", method: paymentMethod },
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

      return created;
    });

    const fullOrder = await orderRepository.findOrderFullAfterCreate(
      newOrder.id,
    );
    return fullOrder;
  },

  async getOrderById(orderId: string, userId: string, role: Role) {
    const isAdmin = role === "admin";
    const where: Prisma.OrderWhereInput = {
      id: orderId,
      ...(isAdmin ? {} : { userId }),
    };
    const order = await orderRepository.findOrderByIdForDetail(where, isAdmin);
    if (!order) throw new AppError("Order not found", 404);
    return order;
  },

  async cancelOrder(orderId: string, userId: string, reason: string) {
    const order = await orderRepository.findOrderFirst({ id: orderId, userId });
    if (!order) throw new AppError("Order not found", 404);
    if (order.status === "cancelled")
      throw new AppError("Order already cancelled", 400);
    if (["delivered", "shipping"].includes(order.status)) {
      throw new AppError("Cannot cancel a delivered or shipping order", 400);
    }

    if (order.status === "pending") {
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
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError("Order not found", 404);

    const validTransitions: Record<string, string[]> = {
      pending: ["confirmed"],
      confirmed: ["shipping"],
      shipping: ["delivered"],
    };

    if (!validTransitions[order.status]?.includes(status)) {
      throw new AppError(
        `Cannot transition from ${order.status} to ${status}`,
        400,
      );
    }

    const updateData: Prisma.OrderUpdateInput = { status };
    if (status === "confirmed") updateData.confirmedAt = new Date();
    if (status === "shipping") updateData.shippingAt = new Date();
    if (status === "delivered") updateData.deliveredAt = new Date();

    await orderRepository.updateOrderStatusWithHistory(orderId, updateData, {
      status: status as OrderStatus,
      note,
      updatedById: adminUserId,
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
        await orderRepository.updateOrder(tx, cancelReq.orderId, {
          status: "cancelled",
          cancelReason: cancelReq.reason,
          cancelledAt: new Date(),
          hasCancelRequest: false,
          ...(order.paymentStatus === "paid" && { paymentStatus: "failed" }),
        });

        await orderRepository.createOrderStatusHistory(tx, {
          orderId: cancelReq.orderId,
          status: "cancelled",
          note: `Cancel request approved: ${adminResponse ?? ""}`,
          updatedById: adminUserId,
        });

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

  async buildRepayPaymentUrl(orderId: string, userId: string) {
    const order = await orderRepository.findOrderEligibleForRepay(
      orderId,
      userId,
    );
    if (!order) {
      throw new AppError("Order not found or not eligible for repayment", 404);
    }
    return buildVnpayPaymentUrl(
      order.id,
      Number(order.totalAfterDiscountAndShipping),
      order.code,
    );
  },

  /** Browser return URL — cập nhật đơn rồi redirect. */
  async handleVnpayCallback(query: Record<string, string>) {
    const orderId = query.vnp_TxnRef;
    const responseCode = query.vnp_ResponseCode;
    const transactionId = query.vnp_TransactionNo;
    const amount = parseInt(query.vnp_Amount, 10) / 100;

    const isValid = verifyVnpaySecureHash(query);
    const isSuccess = responseCode === "00" && isValid;

    const order = orderId ? await orderRepository.findOrderById(orderId) : null;
    if (order && orderId) {
      await orderRepository.updateOrderPaymentAndHistory(
        orderId,
        {
          paymentStatus: isSuccess ? "paid" : "failed",
          paymentTransactionId: transactionId,
          paidAt: isSuccess ? new Date() : null,
        },
        {
          orderId,
          status: isSuccess ? "paid" : "failed",
          transactionId,
          amount,
          method: "vnpay",
          responseData: query as unknown as Prisma.InputJsonValue,
        },
      );
    }

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const redirectUrl = `${clientUrl}/orders/${orderId ?? ""}?payment=${isSuccess ? "success" : "failed"}`;
    return { redirectUrl };
  },

  /** IPN JSON response cho VNPAY. */
  async handleVnpayIpn(
    query: Record<string, string>,
  ): Promise<{ rspCode: string; message: string }> {
    if (!verifyVnpaySecureHash(query)) {
      return { rspCode: "97", message: "Invalid signature" };
    }

    const orderId = query.vnp_TxnRef;
    const responseCode = query.vnp_ResponseCode;
    const transactionId = query.vnp_TransactionNo;
    const amount = parseInt(query.vnp_Amount, 10) / 100;

    const order = await orderRepository.findOrderById(orderId);
    if (!order) return { rspCode: "01", message: "Order not found" };
    if (order.paymentStatus === "paid") {
      return { rspCode: "02", message: "Order already paid" };
    }

    const isSuccess = responseCode === "00";
    await orderRepository.updateOrderPaymentAndHistory(
      orderId,
      {
        paymentStatus: isSuccess ? "paid" : "failed",
        paymentTransactionId: transactionId,
        paidAt: isSuccess ? new Date() : null,
      },
      {
        orderId,
        status: isSuccess ? "paid" : "failed",
        transactionId,
        amount,
        method: "vnpay",
        responseData: query as unknown as Prisma.InputJsonValue,
      },
    );

    return { rspCode: "00", message: "Confirm Success" };
  },
};
