import type {
  CancelRequestStatus,
  OrderStatus,
  PaymentStatus,
  Prisma,
  ShippingStatus,
} from "@prisma/client";
import { AppError } from "../exceptions/app-error";
import { orderRepository } from "../repository/order.repository";
import { generateOrderCode } from "../common/utils/order-code";
import { DEFAULT_SHIPPING_FEE } from "../common/constants/order.constants";
import { couponService } from "./coupon.service";
import { paymentService } from "../modules/payment/payment.service";
import {
  assertCanAdminConfirmOrder,
  assertOrderStatusTransition,
  assertPaymentStatusTransition,
  assertShippingStatusTransition,
  paymentStatusForDelivered,
} from "../domain/order/order-status-transitions";
import { paymentSummaryFromOrder } from "../mapper/order.mapper";
import { couponRepository } from "../repository/coupon.repository";
import { isAdminRole, type UserRole } from "../common/constants/auth.constants";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";

type CartWithSelected = NonNullable<
  Awaited<ReturnType<typeof orderRepository.findCartWithSelectedItems>>
>;
type CartItem = CartWithSelected["items"][number];
type CouponData = Awaited<ReturnType<typeof couponRepository.findActiveByCode>>;
type OrderRow = NonNullable<
  Awaited<ReturnType<typeof orderRepository.findOrderById>>
>;

/**
 * Chuẩn hóa đơn hàng trả về API
 * @param row - Đơn hàng
 * @returns Đơn hàng
 */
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

/**
 * Hoàn tồn kho biến thể khi đơn đã trừ kho
 * @param tx Transaction
 * @param orderId ID đơn hàng
 * @param inventoryDeducted Đã trừ kho
 * @returns Promise<void>
 */
async function restoreInventoryIfDeducted(
  tx: Prisma.TransactionClient,
  orderId: string,
  inventoryDeducted: boolean,
) {
  if (!inventoryDeducted) return;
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

/**
 * Giảm lượt dùng coupon khi hủy đơn
 * @param tx Transaction
 * @param couponId ID coupon
 * @param options Options
 * @returns Promise<void>
 */
async function releaseCouponOnCancel(
  tx: Prisma.TransactionClient,
  couponId: string | null,
  options?: { userId?: string; resetUserCoupon?: boolean },
) {
  if (!couponId) return;
  await orderRepository.decrementCouponUses(tx, couponId);
  if (options?.resetUserCoupon && options.userId) {
    await orderRepository.resetUserCouponsForOrder(
      tx,
      options.userId,
      couponId,
    );
  }
}

/**
 * Dựng điều kiện lọc danh sách đơn
 * @param params Parameters
 * @returns Prisma.OrderWhereInput
 */
function buildOrderListWhere(params: {
  userId: string;
  isAdmin: boolean;
  status?: string;
  paymentStatus?: string;
  shippingStatus?: string;
  search?: string;
}): Prisma.OrderWhereInput {
  const where: Prisma.OrderWhereInput = {};
  if (!params.isAdmin) where.userId = params.userId;
  if (params.status) where.status = params.status as OrderStatus;
  if (params.paymentStatus === "not_paid") {
    where.paymentStatus = { in: ["unpaid", "pending"] };
  } else if (params.paymentStatus) {
    where.paymentStatus = params.paymentStatus as PaymentStatus;
  }
  if (params.shippingStatus) {
    where.shippingStatus = params.shippingStatus as ShippingStatus;
  }
  if (params.search && params.isAdmin) {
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
  return where;
}

interface CheckoutContext {
  userId: string;
  address: NonNullable<
    Awaited<ReturnType<typeof orderRepository.findAddressForUser>>
  >;
  cart: CartWithSelected;
  paymentMethod: "cod" | "vnpay";
  note?: string;
  subTotal: number;
  shippingFee: number;
  discount: number;
  total: number;
  code: string;
  paymentStatusOnCreate: PaymentStatus;
  couponData: CouponData;
}

/**
 * Đọc và validate dữ liệu checkout
 * @param userId ID người dùng
 * @param body Body
 * @returns Promise<CheckoutContext>
 */
async function loadCheckoutContext(
  userId: string,
  body: {
    addressId: string;
    paymentMethod: "cod" | "vnpay";
    note?: string;
    couponCode?: string;
  },
): Promise<CheckoutContext> {
  const { addressId, paymentMethod, note, couponCode } = body;

  const address = await orderRepository.findAddressForUser(addressId, userId);
  if (!address) throw new AppError("Không tìm thấy địa chỉ giao hàng", 404);

  const cart = await orderRepository.findCartWithSelectedItems(userId);
  if (!cart || cart.items.length === 0) {
    throw new AppError("Chưa chọn sản phẩm nào trong giỏ", 400);
  }

  const subTotal = cart.items.reduce(
    (acc, item) => acc + Number(item.price) * item.quantity,
    0,
  );
  const shippingFee = DEFAULT_SHIPPING_FEE;
  let discount = 0;
  let couponData: CouponData = null;

  if (couponCode) {
    const resolved = await couponService.resolveForCheckout(
      userId,
      couponCode,
      subTotal,
    );
    discount = resolved.discount;
    couponData = resolved.coupon;
  }

  const paymentStatusOnCreate: PaymentStatus =
    paymentMethod === "cod" ? "unpaid" : "pending";

  return {
    userId,
    address,
    cart,
    paymentMethod,
    note,
    subTotal,
    shippingFee,
    discount,
    total: subTotal + shippingFee - discount,
    code: generateOrderCode(),
    paymentStatusOnCreate,
    couponData,
  };
}

/**
 * Ghi đơn trong transaction: kiểm tra kho, tạo order, trừ kho, coupon, xóa giỏ.
 * @param tx Transaction
 * @param ctx Context
 * @returns Promise<{ order: { id: string }; vnpayTxnRef?: string }>
 */
async function commitCheckout(
  tx: Prisma.TransactionClient,
  ctx: CheckoutContext,
): Promise<{ order: { id: string }; vnpayTxnRef?: string }> {
  const {
    userId,
    address,
    cart,
    paymentMethod,
    note,
    subTotal,
    shippingFee,
    discount,
    total,
    code,
    paymentStatusOnCreate,
    couponData,
  } = ctx;

  for (const item of cart.items) {
    const variantSize = await orderRepository.findVariantSize(
      tx,
      item.variantId,
      item.sizeId,
    );
    if (!variantSize || variantSize.quantity < item.quantity) {
      throw new AppError(
        `Không đủ tồn kho cho sản phẩm ${item.productName}`,
        400,
      );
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
      create: cart.items.map((item: CartItem) => ({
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
    const userCoupon = await couponRepository.findUserCouponTx(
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
}

/**
 * Sau khi commit: load đơn đầy đủ và tạo URL VNPay nếu cần
 * @param createdOrderId ID đơn hàng
 * @param paymentMethod Phương thức thanh toán
 * @param vnpayTxnRef ID transaction VNPay
 * @param clientIp IP client
 * @returns Promise<{ order: { id: string }; paymentUrl?: string }>
 */
async function finalizeCreatedOrder(
  createdOrderId: string,
  paymentMethod: "cod" | "vnpay",
  vnpayTxnRef: string | undefined,
  clientIp?: string,
) {
  const fullOrder =
    await orderRepository.findOrderFullAfterCreate(createdOrderId);
  if (!fullOrder) throw new AppError(ErrorMessages.ORDER_CREATE_FAILED, 500);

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

  return { order: publicOrder, paymentUrl: undefined };
}

/**
 * Hủy ngay đơn pending: cập nhật trạng thái, hoàn kho và coupon
 * @param orderId ID đơn hàng
 * @param userId ID người dùng
 * @param reason Lý do hủy
 * @param order Order
 * @returns Promise<{ data: null; message: string }>
 */
async function cancelPendingOrder(
  orderId: string,
  userId: string,
  reason: string,
  order: OrderRow,
) {
  if (order.paymentMethod === "vnpay" && order.paymentStatus === "paid") {
    throw new AppError(ErrorMessages.ORDER_VNPAY_PAID_NO_SELF_CANCEL, 400);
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
    await restoreInventoryIfDeducted(tx, orderId, order.inventoryDeducted);
    await releaseCouponOnCancel(tx, order.couponId, {
      userId,
      resetUserCoupon: true,
    });
  });

  return {
    data: null,
    message: SuccessMessages.ORDER_CANCELLED,
  };
}

/**
 * Gửi yêu cầu hủy khi đơn đã confirmed (chờ admin duyệt).
 * @param orderId ID đơn hàng
 * @param userId ID người dùng
 * @param reason Lý do hủy
 * @returns Promise<{ data: { id: string }; message: string; statusCode: number }>
 */
async function submitCancelRequest(
  orderId: string,
  userId: string,
  reason: string,
) {
  const existingRequest =
    await orderRepository.findCancelRequestByOrderId(orderId);
  if (existingRequest) {
    throw new AppError(ErrorMessages.ORDER_CANCEL_REQUEST_EXISTS, 409);
  }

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

  return {
    data: request,
    message: SuccessMessages.ORDER_CANCEL_REQUEST_SUBMITTED,
    statusCode: 201,
  };
}

/**
 * Admin: chuyển đơn sang trạng thái đang giao (shipping)
 * @param orderId ID đơn hàng
 * @param adminUserId ID người dùng
 * @param note Ghi chú
 * @returns Promise<void>
 */
async function markShipping(
  orderId: string,
  adminUserId: string,
  note?: string,
) {
  const order = await orderRepository.findOrderById(orderId);
  if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);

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
}

/**
 * Admin: xác nhận đơn pending → confirmed.
 * @param orderId ID đơn hàng
 * @param adminUserId ID người dùng
 * @param note Ghi chú
 * @returns Promise<void>
 */
async function executeConfirmOrder(
  orderId: string,
  adminUserId: string,
  note?: string,
) {
  const order = await orderRepository.findOrderById(orderId);
  if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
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
}

/**
 * Admin: giao hàng thành công → completed + cập nhật payment nếu cần.
 * @param orderId ID đơn hàng
 * @param adminUserId ID người dùng
 * @param note Ghi chú
 * @returns Promise<void>
 */
async function executeMarkDelivered(
  orderId: string,
  adminUserId: string,
  note?: string,
) {
  const order = await orderRepository.findOrderById(orderId);
  if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
  if (order.status === "cancelled" || order.status === "completed") {
    throw new AppError(ErrorMessages.ORDER_INVALID_STATE, 400);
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
    await tx.order.update({ where: { id: orderId }, data: orderUpdate });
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
}

export const orderService = {
  /**
   * Lấy danh sách đơn hàng
   * @param params Parameters
   * @returns Promise<{ data: { id: string }; message: string; statusCode: number }>
   */
  async listOrders(params: {
    userId: string;
    role: UserRole;
    skip: number;
    limit: number;
    status?: string;
    paymentStatus?: string;
    shippingStatus?: string;
    search?: string;
  }) {
    const isAdmin = isAdminRole(params.role);
    const where = buildOrderListWhere({
      userId: params.userId,
      isAdmin,
      status: params.status,
      paymentStatus: params.paymentStatus,
      shippingStatus: params.shippingStatus,
      search: params.search,
    });

    const [orders, total] = await Promise.all([
      orderRepository.findManyOrders(where, params.skip, params.limit, isAdmin),
      orderRepository.countOrders(where),
    ]);
    return {
      data: orders.map((o) => mapPublicOrder(o)),
      total,
      message: SuccessMessages.LIST_RETRIEVED,
    };
  },

  /**
   * Tạo đơn hàng
   * @param userId ID người dùng
   * @param body Body
   * @param clientIp IP client
   * @returns Promise<{ data: { id: string }; message: string; statusCode: number }>
   */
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
    const ctx = await loadCheckoutContext(userId, body);
    const { order, vnpayTxnRef } = await orderRepository.runTransaction((tx) =>
      commitCheckout(tx, ctx),
    );
    const payload = await finalizeCreatedOrder(
      order.id,
      ctx.paymentMethod,
      vnpayTxnRef,
      clientIp,
    );
    return {
      data: payload,
      message: SuccessMessages.ORDER_CREATED,
      statusCode: 201,
    };
  },

  /**
   * Lấy đơn hàng theo ID
   * @param orderId ID đơn hàng
   * @param userId ID người dùng
   * @param role Vai trò
   * @returns Promise<{ data: { id: string }; message: string; statusCode: number }>
   */
  async getOrderById(orderId: string, userId: string, role: UserRole) {
    const isAdmin = isAdminRole(role);
    const where: Prisma.OrderWhereInput = {
      id: orderId,
      ...(isAdmin ? {} : { userId }),
    };
    const order = await orderRepository.findOrderByIdForDetail(where, isAdmin);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    return {
      data: mapPublicOrder(order),
      message: SuccessMessages.ORDER_RETRIEVED,
    };
  },

  async cancelOrder(orderId: string, userId: string, reason: string) {
    const order = await orderRepository.findOrderFirst({ id: orderId, userId });
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    if (order.status === "cancelled") {
      throw new AppError(ErrorMessages.ORDER_ALREADY_CANCELLED, 400);
    }
    if (order.status === "completed" || order.status === "refunded") {
      throw new AppError(ErrorMessages.ORDER_CANNOT_CANCEL_COMPLETED, 400);
    }
    if (
      order.shippingStatus === "shipping" ||
      order.shippingStatus === "delivered"
    ) {
      throw new AppError(ErrorMessages.ORDER_CANNOT_CANCEL_SHIPPING, 400);
    }

    if (order.status === "pending") {
      return cancelPendingOrder(orderId, userId, reason, order);
    }
    if (order.status === "confirmed") {
      return submitCancelRequest(orderId, userId, reason);
    }
    throw new AppError(ErrorMessages.ORDER_CANNOT_CANCEL, 400);
  },

  /**
   * Lấy danh sách yêu cầu hủy đơn hàng của người dùng
   * @param userId ID người dùng
   * @returns Promise<{ data: { id: string }; message: string; statusCode: number }>
   */
  async listUserCancelRequests(userId: string) {
    const data = await orderRepository.findUserCancelRequests(userId);
    return {
      data,
      message: SuccessMessages.ORDER_CANCEL_REQUESTS_RETRIEVED,
    };
  },

  /**
   * Cập nhật trạng thái đơn hàng
   * @param orderId ID đơn hàng
   * @param adminUserId ID người dùng
   * @param status Trạng thái
   * @param note Ghi chú
   * @returns Promise<{ data: null; message: string; statusCode: number }>
   */
  async updateOrderStatus(
    orderId: string,
    adminUserId: string,
    status: "confirmed" | "shipping" | "delivered",
    note?: string,
  ) {
    if (status === "confirmed") {
      await executeConfirmOrder(orderId, adminUserId, note);
    } else if (status === "shipping") {
      await markShipping(orderId, adminUserId, note);
    } else {
      await executeMarkDelivered(orderId, adminUserId, note);
    }
    return { data: null, message: SuccessMessages.ORDER_STATUS_UPDATED };
  },

  /**
   * Xác nhận đơn hàng
   * @param orderId ID đơn hàng
   * @param adminUserId ID người dùng
   * @param note Ghi chú
   * @returns Promise<{ data: null; message: string; statusCode: number }>
   */
  async confirmOrder(orderId: string, adminUserId: string, note?: string) {
    await executeConfirmOrder(orderId, adminUserId, note);
    return { data: null, message: SuccessMessages.ORDER_CONFIRMED };
  },

  /**
   * Đánh dấu đơn hàng đã giao
   * @param orderId ID đơn hàng
   * @param adminUserId ID người dùng
   * @param note Ghi chú
   * @returns Promise<{ data: null; message: string; statusCode: number }>
   */
  async markDelivered(orderId: string, adminUserId: string, note?: string) {
    await executeMarkDelivered(orderId, adminUserId, note);
    return { data: null, message: SuccessMessages.ORDER_DELIVERED };
  },

  /**
   * Cập nhật trạng thái vận chuyển
   * @param orderId ID đơn hàng
   * @param adminUserId ID người dùng
   * @param next Trạng thái
   * @param note Ghi chú
   * @returns Promise<{ data: null; message: string; statusCode: number }>
   */
  async updateShippingStatus(
    orderId: string,
    adminUserId: string,
    next: ShippingStatus,
    note?: string,
  ) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    if (order.status === "cancelled" || order.status === "completed") {
      throw new AppError(ErrorMessages.ORDER_SHIPPING_TERMINAL, 400);
    }
    assertShippingStatusTransition(order.shippingStatus, next);
    await orderRepository.runTransaction(async (tx) => {
      const data: Prisma.OrderUpdateInput = { shippingStatus: next };
      if (next === "shipping" && order.status === "confirmed") {
        assertOrderStatusTransition("confirmed", "shipping");
        data.status = "shipping";
        data.shippingAt = new Date();
      }
      await tx.order.update({ where: { id: orderId }, data });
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
    return { data: null, message: SuccessMessages.ORDER_SHIPPING_UPDATED };
  },

  /**
   * Đánh dấu đơn hàng giao thất bại
   * @param orderId ID đơn hàng
   * @param adminUserId ID người dùng
   * @param note Ghi chú
   * @returns Promise<{ data: null; message: string; statusCode: number }>
   */
  async markDeliveryFailed(
    orderId: string,
    adminUserId: string,
    note?: string,
  ) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    if (order.paymentMethod === "vnpay" && order.paymentStatus === "paid") {
      throw new AppError(ErrorMessages.ORDER_VNPAY_DELIVERY_FAILED, 400);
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
      await restoreInventoryIfDeducted(tx, orderId, order.inventoryDeducted);
      await releaseCouponOnCancel(tx, order.couponId);
    });
    return { data: null, message: SuccessMessages.ORDER_DELIVERY_FAILED };
  },

  /**
   * Hoàn trả đơn hàng
   * @param orderId ID đơn hàng
   * @param adminUserId ID người dùng
   * @param partial Phần trăm hoàn trả
   * @param note Ghi chú
   * @returns Promise<{ data: null; message: string; statusCode: number }>
   */
  async refundOrder(
    orderId: string,
    adminUserId: string,
    partial: boolean,
    note?: string,
  ) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    if (order.paymentStatus !== "paid") {
      throw new AppError(ErrorMessages.ORDER_REFUND_PAID_ONLY, 400);
    }
    const nextPay: PaymentStatus = partial ? "partial_refund" : "refunded";
    assertPaymentStatusTransition(order.paymentStatus, nextPay);
    const nextOrder: OrderStatus = "refunded";
    assertOrderStatusTransition(order.status, nextOrder);

    await orderRepository.runTransaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { paymentStatus: nextPay, status: nextOrder },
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
    return { data: null, message: SuccessMessages.ORDER_REFUND_RECORDED };
  },

  /**
   * Lấy danh sách yêu cầu hủy đơn hàng (admin)
   * @param params Parameters
   * @returns Promise<{ data: { id: string }; message: string; statusCode: number }>
   */
  async listAdminCancelRequests(params: {
    skip: number;
    limit: number;
    status?: string;
  }) {
    const where: Prisma.CancelRequestWhereInput = {};
    if (params.status) {
      where.status = params.status as CancelRequestStatus;
    }
    const [requests, total] = await Promise.all([
      orderRepository.findManyCancelRequests(where, params.skip, params.limit),
      orderRepository.countCancelRequests(where),
    ]);
    return {
      data: requests,
      total,
      message: SuccessMessages.LIST_RETRIEVED,
    };
  },

  /**
   * Xử lý yêu cầu hủy đơn hàng
   * @param requestId ID yêu cầu hủy đơn hàng
   * @param adminUserId ID người dùng
   * @param body Body
   * @returns Promise<{ data: null; message: string; statusCode: number }>
   */
  async processCancelRequest(
    requestId: string,
    adminUserId: string,
    body: { status: "approved" | "rejected"; adminResponse?: string },
  ) {
    const { status, adminResponse } = body;

    const cancelReq = await orderRepository.findCancelRequestById(requestId);
    if (!cancelReq) throw new AppError(ErrorMessages.CANCEL_REQUEST_NOT_FOUND, 404);
    if (cancelReq.status !== "pending") {
      throw new AppError(ErrorMessages.CANCEL_REQUEST_PROCESSED, 400);
    }

    const order = await orderRepository.findOrderById(cancelReq.orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);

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
        await restoreInventoryIfDeducted(
          tx,
          cancelReq.orderId,
          order.inventoryDeducted,
        );
        await releaseCouponOnCancel(tx, order.couponId);
      } else {
        await orderRepository.updateOrder(tx, cancelReq.orderId, {
          hasCancelRequest: false,
        });
      }
    });

    return {
      data: null,
      message:
        status === "approved"
          ? SuccessMessages.ORDER_CANCEL_REQUEST_APPROVED
          : SuccessMessages.ORDER_CANCEL_REQUEST_REJECTED,
    };
  },

  /**
   * Tạo lại link thanh toán VNPay
   * @param orderId ID đơn hàng
   * @param userId ID người dùng
   * @param clientIp IP client
   * @returns Promise<{ data: { paymentUrl: string }; message: string; statusCode: number }>
   */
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
      throw new AppError(ErrorMessages.ORDER_REPAY_INELIGIBLE, 404);
    }

    const txnRef = await orderRepository.runTransaction(async (tx) => {
      const fresh = await tx.order.findUnique({ where: { id: orderId } });
      if (!fresh) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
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
    if (!refreshed) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    const paymentUrl = await paymentService.createVnpayPaymentUrlForOrder(
      refreshed.id,
      Number(refreshed.totalAfterDiscountAndShipping),
      refreshed.code,
      clientIp,
      txnRef,
    );
    return {
      data: { paymentUrl },
      message: SuccessMessages.ORDER_PAYMENT_URL_GENERATED,
    };
  },
};
