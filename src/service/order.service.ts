import type { PoolClient } from "pg";
import { AppError } from "../exceptions/app-error";
import type { OrderStatus, PaymentStatus, PaymentMethod } from "../common/constants/domain-values";
import { orderRepository } from "../repository/order.repository";
import { userRepository } from "../repository/user.repository";
import { generateOrderCode } from "../common/utils/order-code";
import {
  calcShippingFee,
  RETURN_REQUEST_WINDOW_DAYS,
} from "../common/constants/order.constants";
import {
  ADMIN_ASSIGNABLE_STATUSES,
  ORDER_STATUS,
  ORDER_STATUS_LABEL,
  shippingStatusForOrder,
} from "../common/constants/order-status";
import { ORDER_HISTORY_STATUS } from "../common/constants/order-history-status";
import {
  enrichOrderStatusHistoryNotes,
  resolveShipperDisplayName,
  shipperAssignmentHistoryNote,
  shipperReassignmentHistoryNote,
} from "../common/utils/order-status-history-notes";
import { couponService } from "./coupon.service";
import { paymentService } from "../modules/payment/payment.service";
import {
  assertCanAdminConfirmOrder,
  assertOrderStatusTransition,
  assertPaymentStatusTransition,
  paymentStatusForDelivered,
} from "../domain/order/order-status-transitions";
import { paymentSummaryFromOrder } from "../mapper/order.mapper";
import { couponRepository } from "../repository/coupon.repository";
import { isAdminRole, isShipperRole, type UserRole } from "../common/constants/auth.constants";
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
  const status = String(out.status);
  return {
    ...out,
    payment,
    statusLabel: ORDER_STATUS_LABEL[status as OrderStatus] ?? status,
    shipper: (row as { shipper?: unknown }).shipper ?? null,
  };
}

function parseStatusFilter(status?: string): {
  status?: string;
  statusIn?: string[];
} {
  if (!status) return {};
  const parts = status
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length > 1) return { statusIn: parts };
  return { status: parts[0] };
}

/**
 * Hoàn tồn kho biến thể khi đơn đã trừ kho
 * @param tx Transaction
 * @param orderId ID đơn hàng
 * @param inventoryDeducted Đã trừ kho
 * @returns Promise<void>
 */
async function restoreInventoryIfDeducted(
  tx: PoolClient,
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
  tx: PoolClient,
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
 */
function buildOrderListWhere(params: {
  userId: string;
  isAdmin: boolean;
  shipperId?: string;
  status?: string;
  paymentStatus?: string;
  shippingStatus?: string;
  search?: string;
}) {
  const where: {
    userId?: string;
    shipperId?: string;
    status?: string;
    statusIn?: string[];
    paymentStatus?: string;
    shippingStatus?: string;
    code?: string;
  } = {};
  if (!params.isAdmin && !params.shipperId) {
    where.userId = params.userId;
  }
  if (params.shipperId) {
    where.shipperId = params.shipperId;
  }
  Object.assign(where, parseStatusFilter(params.status));
  if (params.paymentStatus && params.paymentStatus !== "not_paid") {
    where.paymentStatus = params.paymentStatus;
  }
  if (params.shippingStatus) {
    where.shippingStatus = params.shippingStatus;
  }
  if (params.search && (params.isAdmin || params.shipperId)) {
    const search = params.search.trim();
    if (search) {
      where.code = search;
    }
  }
  return where;
}

async function transitionOrder(params: {
  orderId: string;
  from: OrderStatus;
  to: OrderStatus;
  actorId: string;
  note?: string;
  extra?: Record<string, unknown>;
  after?: (tx: PoolClient) => Promise<void>;
}) {
  assertOrderStatusTransition(params.from, params.to);
  await orderRepository.runTransaction(async (tx) => {
    await orderRepository.updateOrder(tx, params.orderId, {
      status: params.to,
      shippingStatus: shippingStatusForOrder(params.to),
      ...params.extra,
    });
    await orderRepository.createOrderStatusHistory(tx, {
      orderId: params.orderId,
      status: params.to,
      note: params.note ?? ORDER_STATUS_LABEL[params.to],
      updatedById: params.actorId,
    });
    if (params.after) await params.after(tx);
  });
}

function assertOrderAssignedToShipper(order: OrderRow, actorId: string, role: string) {
  if (isAdminRole(role)) return;
  if (order.shipperId !== actorId) {
    throw new AppError(ErrorMessages.ORDER_NOT_ASSIGNED_TO_SHIPPER, 403);
  }
}

async function loadActiveShipper(shipperId: string) {
  const shipper = await userRepository.findAdminUser(shipperId);
  if (!shipper || shipper.role !== "shipper" || !shipper.isActive) {
    throw new AppError(ErrorMessages.ORDER_SHIPPER_NOT_FOUND, 400);
  }
  return shipper;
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
  const shippingFee = calcShippingFee(subTotal);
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
  tx: PoolClient,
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
    items: cart.items.map((item: CartItem) => ({
      variantId: item.variantId,
      sizeId: item.sizeId,
      productName: item.productName,
      quantity: item.quantity,
      price: item.price,
      image: item.image?.trim() || "",
    })),
  });

  await orderRepository.createOrderStatusHistory(tx, {
    orderId: created.id, status: "pending", note: "Order placed", updatedById: userId,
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
function assertWithinReturnWindow(deliveredAt: Date | null) {
  if (!deliveredAt) {
    throw new AppError(ErrorMessages.ORDER_RETURN_NOT_DELIVERED, 400);
  }
  const deadline = new Date(deliveredAt);
  deadline.setDate(deadline.getDate() + RETURN_REQUEST_WINDOW_DAYS);
  if (Date.now() > deadline.getTime()) {
    throw new AppError(ErrorMessages.ORDER_RETURN_WINDOW_EXPIRED, 400);
  }
}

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
 * Admin: xác nhận đơn pending → confirmed.
 */
async function executeConfirmOrder(
  orderId: string,
  adminUserId: string,
  note?: string,
) {
  const order = await orderRepository.findOrderById(orderId);
  if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
  assertCanAdminConfirmOrder({
    paymentMethod: order.paymentMethod as PaymentMethod,
    paymentStatus: order.paymentStatus as PaymentStatus,
    orderStatus: order.status as OrderStatus,
  });
  await transitionOrder({
    orderId,
    from: order.status as OrderStatus,
    to: ORDER_STATUS.CONFIRMED,
    actorId: adminUserId,
    note: note ?? ORDER_STATUS_LABEL.confirmed,
    extra: { confirmedAt: new Date() },
  });
}

/**
 * Admin: confirmed → preparing.
 */
async function executePrepareOrder(
  orderId: string,
  adminUserId: string,
  note?: string,
) {
  const order = await orderRepository.findOrderById(orderId);
  if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
  await transitionOrder({
    orderId,
    from: order.status as OrderStatus,
    to: ORDER_STATUS.PREPARING,
    actorId: adminUserId,
    note: note ?? ORDER_STATUS_LABEL.preparing,
  });
}

/**
 * Admin: phân công shipper → awaiting_shipper.
 */
async function executeAssignShipper(
  orderId: string,
  adminUserId: string,
  shipperId: string,
  note?: string,
) {
  const order = await orderRepository.findOrderById(orderId);
  if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
  const isPendingReassignment =
    order.status === ORDER_STATUS.AWAITING_SHIPPER && Boolean(order.shipperId);
  if (
    !isPendingReassignment &&
    !ADMIN_ASSIGNABLE_STATUSES.includes(order.status as OrderStatus)
  ) {
    throw new AppError(ErrorMessages.ORDER_CANNOT_ASSIGN_SHIPPER, 400);
  }
  if (order.shipperId === shipperId) {
    throw new AppError(ErrorMessages.ORDER_SHIPPER_ALREADY_ASSIGNED, 400);
  }
  const shipper = await loadActiveShipper(shipperId);
  const newShipperName = shipper.name?.trim() || null;
  if (isPendingReassignment) {
    const previousName = await resolveShipperDisplayName(order.shipperId);
    const historyNote = shipperReassignmentHistoryNote(
      newShipperName,
      previousName,
      note,
    );
    await orderRepository.runTransaction(async (tx) => {
      await orderRepository.updateOrder(tx, orderId, {
        shipperId,
        assignedAt: new Date(),
      });
      await orderRepository.createOrderStatusHistory(tx, {
        orderId,
        status: ORDER_STATUS.AWAITING_SHIPPER,
        note: historyNote,
        updatedById: adminUserId,
      });
    });
    return;
  }
  await transitionOrder({
    orderId,
    from: order.status as OrderStatus,
    to: ORDER_STATUS.AWAITING_SHIPPER,
    actorId: adminUserId,
    note: shipperAssignmentHistoryNote(newShipperName, note),
    extra: { shipperId, assignedAt: new Date() },
  });
}

/**
 * Shipper: giao thành công → delivered + cập nhật payment nếu cần.
 */
async function executeMarkDelivered(
  orderId: string,
  actorId: string,
  role: string,
  note?: string,
  deliveryProofUrl?: string,
) {
  const order = await orderRepository.findOrderById(orderId);
  if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
  assertOrderAssignedToShipper(order, actorId, role);
  const nextPay = paymentStatusForDelivered(
    order.paymentMethod as PaymentMethod,
    order.paymentStatus as PaymentStatus,
  );
  assertPaymentStatusTransition(order.paymentStatus as PaymentStatus, nextPay);
  const paymentStatusChanged = order.paymentStatus !== nextPay;

  await transitionOrder({
    orderId,
    from: order.status as OrderStatus,
    to: ORDER_STATUS.DELIVERED,
    actorId,
    note: note ?? ORDER_STATUS_LABEL.delivered,
    extra: {
      deliveredAt: new Date(),
      ...(deliveryProofUrl ? { deliveryProofUrl } : {}),
      ...(paymentStatusChanged
        ? {
            paymentStatus: nextPay,
            ...(order.paymentMethod === "cod" ? { paidAt: new Date() } : {}),
          }
        : {}),
    },
    after: async (tx) => {
      if (!paymentStatusChanged) return;
      await tx.query(
        `INSERT INTO order_payment_history (order_id, status, method, amount) VALUES ($1, $2, $3, $4)`,
        [orderId, nextPay, order.paymentMethod, order.totalAfterDiscountAndShipping],
      );
    },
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
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
    };
  },

  async getShipperCodReconciliation(
    userId: string,
    role: UserRole,
    from: string,
    to: string,
  ) {
    if (!isShipperRole(role)) {
      throw new AppError(ErrorMessages.ORDER_NOT_ASSIGNED_TO_SHIPPER, 403);
    }
    const report = await orderRepository.findShipperCodReconciliation(
      userId,
      from,
      to,
    );
    return {
      data: {
        totalOrders: Number(report?.totalOrders ?? 0),
        totalAmount: Number(report?.totalAmount ?? 0),
        orders: (report?.orders ?? []).map((order) => ({
          ...order,
          amount: Number(order.amount),
        })),
      },
      message: SuccessMessages.SHIPPER_COD_RECONCILIATION_RETRIEVED,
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
    const where = {
      id: orderId,
      ...(isAdmin ? {} : { userId }),
    };
    const order = await orderRepository.findOrderByIdForDetail(where, isAdmin);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    if (order.statusHistory?.length) {
      order.statusHistory = await enrichOrderStatusHistoryNotes(
        order.statusHistory,
      );
    }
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
    if (
      order.status === ORDER_STATUS.DELIVERED ||
      order.status === ORDER_STATUS.REFUNDED
    ) {
      throw new AppError(ErrorMessages.ORDER_CANNOT_CANCEL_COMPLETED, 400);
    }
    if (
      order.status === ORDER_STATUS.AWAITING_SHIPPER ||
      order.status === ORDER_STATUS.PICKED_UP ||
      order.status === ORDER_STATUS.DELIVERING
    ) {
      throw new AppError(ErrorMessages.ORDER_CANNOT_CANCEL_SHIPPING, 400);
    }

    if (order.status === ORDER_STATUS.PENDING) {
      return cancelPendingOrder(orderId, userId, reason, order);
    }
    if (
      order.status === ORDER_STATUS.CONFIRMED ||
      order.status === ORDER_STATUS.PREPARING
    ) {
      return submitCancelRequest(orderId, userId, reason);
    }
    throw new AppError(ErrorMessages.ORDER_CANNOT_CANCEL, 400);
  },

  /**
   * Lấy danh sách yêu cầu hủy đơn hàng của người dùng
   * @param userId ID người dùng
   * @returns Promise<{ data: { id: string }; message: string; statusCode: number }>
   */
  async listUserCancelRequests(userId: string, status?: string) {
    let rows = await orderRepository.findUserCancelRequests(userId);
    if (status && status !== "all") {
      rows = rows.filter((row) => row.status === status);
    }
    return {
      data: { cancelRequests: rows },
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
    status: "confirmed" | "preparing",
    note?: string,
  ) {
    if (status === ORDER_STATUS.CONFIRMED) {
      await executeConfirmOrder(orderId, adminUserId, note);
    } else {
      await executePrepareOrder(orderId, adminUserId, note);
    }
    return { data: null, message: SuccessMessages.ORDER_STATUS_UPDATED };
  },

  async prepareOrder(orderId: string, adminUserId: string, note?: string) {
    await executePrepareOrder(orderId, adminUserId, note);
    return { data: null, message: SuccessMessages.ORDER_PREPARING };
  },

  async assignShipper(
    orderId: string,
    adminUserId: string,
    shipperId: string,
    note?: string,
  ) {
    await executeAssignShipper(orderId, adminUserId, shipperId, note);
    return { data: null, message: SuccessMessages.ORDER_SHIPPER_ASSIGNED };
  },

  async retryDelivery(
    orderId: string,
    adminUserId: string,
    note?: string,
  ) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    await transitionOrder({
      orderId,
      from: order.status as OrderStatus,
      to: ORDER_STATUS.AWAITING_RETRY,
      actorId: adminUserId,
      note: note ?? ORDER_STATUS_LABEL.awaiting_retry,
    });
    return { data: null, message: SuccessMessages.ORDER_AWAITING_RETRY };
  },

  async awaitReturn(orderId: string, adminUserId: string, note?: string) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    await transitionOrder({
      orderId,
      from: order.status as OrderStatus,
      to: ORDER_STATUS.AWAITING_RETURN,
      actorId: adminUserId,
      note: note ?? ORDER_STATUS_LABEL.awaiting_return,
    });
    return { data: null, message: SuccessMessages.ORDER_AWAITING_RETURN };
  },

  async completeReturn(orderId: string, adminUserId: string, note?: string) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    if (order.status !== ORDER_STATUS.AWAITING_RETURN) {
      throw new AppError(ErrorMessages.ORDER_INVALID_STATE, 400);
    }
    if (order.paymentStatus === "paid") {
      return this.refundOrder(orderId, adminUserId, false, note);
    }
    await transitionOrder({
      orderId,
      from: order.status as OrderStatus,
      to: ORDER_STATUS.CANCELLED,
      actorId: adminUserId,
      note: note ?? "Hoàn hàng thành công",
      extra: {
        cancelledAt: new Date(),
        cancelReason: note ?? "Hoàn hàng sau giao thất bại",
      },
      after: async (tx) => {
        await restoreInventoryIfDeducted(tx, orderId, order.inventoryDeducted);
        await releaseCouponOnCancel(tx, order.couponId);
      },
    });
    return { data: null, message: SuccessMessages.ORDER_CANCELLED };
  },

  async listShippers() {
    const shippers = await userRepository.listActiveShippers();
    return {
      data: shippers.map((s) => ({
        id: s.id,
        name: s.name,
        email: s.email,
        phone: s.phone,
      })),
      message: SuccessMessages.SHIPPERS_RETRIEVED,
    };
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
  async markDelivered(
    orderId: string,
    actorId: string,
    role: string,
    note?: string,
    deliveryProofUrl?: string,
  ) {
    if (isShipperRole(role) && !deliveryProofUrl) {
      throw new AppError(ErrorMessages.ORDER_DELIVERY_PROOF_REQUIRED, 400);
    }
    await executeMarkDelivered(orderId, actorId, role, note, deliveryProofUrl);
    return { data: null, message: SuccessMessages.ORDER_DELIVERED };
  },

  async shipperAcceptOrder(
    orderId: string,
    actorId: string,
    role: string,
    note?: string,
    pickupProofUrl?: string,
  ) {
    if (!pickupProofUrl) {
      throw new AppError(ErrorMessages.ORDER_PICKUP_PROOF_REQUIRED, 400);
    }
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    assertOrderAssignedToShipper(order, actorId, role);
    await transitionOrder({
      orderId,
      from: order.status as OrderStatus,
      to: ORDER_STATUS.PICKED_UP,
      actorId,
      note: note ?? ORDER_STATUS_LABEL.picked_up,
      extra: { pickedUpAt: new Date(), pickupProofUrl },
    });
    return { data: null, message: SuccessMessages.ORDER_PICKED_UP };
  },

  async shipperDeclineOrder(
    orderId: string,
    actorId: string,
    role: string,
    note?: string,
  ) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    assertOrderAssignedToShipper(order, actorId, role);
    if (order.status !== ORDER_STATUS.AWAITING_SHIPPER) {
      throw new AppError(ErrorMessages.ORDER_SHIPPER_DECLINE_INVALID_STATE, 400);
    }
    await transitionOrder({
      orderId,
      from: ORDER_STATUS.AWAITING_SHIPPER,
      to: ORDER_STATUS.PREPARING,
      actorId,
      note: note?.trim() || "Người giao hàng từ chối nhận đơn",
      extra: { shipperId: null, assignedAt: null },
    });
    return {
      data: null,
      message: SuccessMessages.ORDER_SHIPPER_ASSIGNMENT_DECLINED,
    };
  },

  async shipperStartDelivery(
    orderId: string,
    actorId: string,
    role: string,
    note?: string,
  ) {
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    assertOrderAssignedToShipper(order, actorId, role);
    await transitionOrder({
      orderId,
      from: order.status as OrderStatus,
      to: ORDER_STATUS.DELIVERING,
      actorId,
      note: note ?? ORDER_STATUS_LABEL.delivering,
      extra: { shippingAt: new Date() },
    });
    return { data: null, message: SuccessMessages.ORDER_DELIVERING };
  },

  async listShipperOrders(params: {
    userId: string;
    role: UserRole;
    skip: number;
    limit: number;
    status?: string;
    search?: string;
  }) {
    const shipperId = isShipperRole(params.role) ? params.userId : undefined;
    if (!shipperId && !isAdminRole(params.role)) {
      throw new AppError(ErrorMessages.ORDER_NOT_ASSIGNED_TO_SHIPPER, 403);
    }
    const where = buildOrderListWhere({
      userId: params.userId,
      isAdmin: isAdminRole(params.role),
      shipperId: shipperId ?? undefined,
      status: params.status,
      search: params.search,
    });
    if (isAdminRole(params.role) && !shipperId) {
      where.statusIn = where.statusIn ?? [
        ORDER_STATUS.AWAITING_SHIPPER,
        ORDER_STATUS.PICKED_UP,
        ORDER_STATUS.DELIVERING,
        ORDER_STATUS.DELIVERED,
        ORDER_STATUS.DELIVERY_FAILED,
        ORDER_STATUS.AWAITING_RETRY,
        ORDER_STATUS.AWAITING_RETURN,
      ];
    }
    const [orders, total] = await Promise.all([
      orderRepository.findManyOrders(where, params.skip, params.limit, true),
      orderRepository.countOrders(where),
    ]);
    return {
      data: orders.map((o) => mapPublicOrder(o)),
      total,
      message: SuccessMessages.SHIPPER_ORDERS_RETRIEVED,
    };
  },

  async getShipperOrderById(orderId: string, userId: string, role: UserRole) {
    const order = await orderRepository.findOrderByIdForDetail(
      { id: orderId },
      true,
    );
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    assertOrderAssignedToShipper(order, userId, role);
    return {
      data: mapPublicOrder(order),
      message: SuccessMessages.ORDER_RETRIEVED,
    };
  },

  async getShipperDashboard(userId: string, role: UserRole) {
    const shipperId = isShipperRole(role) ? userId : undefined;
    const where = buildOrderListWhere({
      userId,
      isAdmin: isAdminRole(role),
      shipperId,
    });
    if (isAdminRole(role) && !shipperId) {
      where.statusIn = [
        ORDER_STATUS.AWAITING_SHIPPER,
        ORDER_STATUS.PICKED_UP,
        ORDER_STATUS.DELIVERING,
        ORDER_STATUS.DELIVERED,
        ORDER_STATUS.DELIVERY_FAILED,
        ORDER_STATUS.AWAITING_RETRY,
        ORDER_STATUS.AWAITING_RETURN,
      ];
    }
    const orders = await orderRepository.findManyOrders(where, 0, 200, true);
    const deliveredCount = orders.filter(
      (o) => o.status === ORDER_STATUS.DELIVERED,
    ).length;
    const stats = {
      awaitingShipper: orders.filter((o) => o.status === ORDER_STATUS.AWAITING_SHIPPER).length,
      pickedUp: orders.filter((o) => o.status === ORDER_STATUS.PICKED_UP).length,
      delivering: orders.filter((o) => o.status === ORDER_STATUS.DELIVERING).length,
      delivered: deliveredCount,
      deliveredToday: deliveredCount,
      failed: orders.filter((o) => o.status === ORDER_STATUS.DELIVERY_FAILED).length,
      codPending: orders
        .filter(
          (o) =>
            o.paymentMethod === "cod" &&
            o.paymentStatus !== "paid" &&
            o.status !== ORDER_STATUS.DELIVERED &&
            o.status !== ORDER_STATUS.CANCELLED &&
            o.status !== ORDER_STATUS.REFUNDED,
        )
        .reduce((sum, o) => sum + Number(o.totalAfterDiscountAndShipping), 0),
    };
    return {
      data: {
        stats,
        recent: orders.slice(0, 8).map((o) => mapPublicOrder(o)),
      },
      message: SuccessMessages.SHIPPER_DASHBOARD_RETRIEVED,
    };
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
    next: string,
    note?: string,
  ) {
    if (next === "packing") {
      await executePrepareOrder(orderId, adminUserId, note);
      return { data: null, message: SuccessMessages.ORDER_PREPARING };
    }
    throw new AppError(
      "Trạng thái vận chuyển đã gộp vào trạng thái đơn. Dùng API phân công shipper hoặc API shipper.",
      400,
    );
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
    actorId: string,
    role: string,
    note?: string,
  ) {
    const reason = note?.trim();
    if (!reason) {
      throw new AppError(ErrorMessages.ORDER_SHIPPER_NOTE_REQUIRED, 400);
    }
    const order = await orderRepository.findOrderById(orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    assertOrderAssignedToShipper(order, actorId, role);
    await transitionOrder({
      orderId,
      from: order.status as OrderStatus,
      to: ORDER_STATUS.DELIVERY_FAILED,
      actorId,
      note: reason,
      extra: {
        deliveryFailedAt: new Date(),
        deliveryFailReason: reason,
      },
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
    const nextPay = (partial ? "partial_refund" : "refunded") as PaymentStatus;
    assertPaymentStatusTransition(order.paymentStatus as PaymentStatus, nextPay);

    await transitionOrder({
      orderId,
      from: order.status as OrderStatus,
      to: ORDER_STATUS.REFUNDED,
      actorId: adminUserId,
      note: note ?? `Hoàn tiền (${partial ? "một phần" : "toàn bộ"})`,
      extra: { paymentStatus: nextPay },
      after: async (tx) => {
        await tx.query(
          `INSERT INTO order_payment_history (order_id, status, method, amount) VALUES ($1, $2, $3, $4)`,
          [orderId, nextPay, order.paymentMethod, order.totalAfterDiscountAndShipping],
        );
        await restoreInventoryIfDeducted(tx, orderId, order.inventoryDeducted);
      },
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
    const where: { status?: string } = {};
    if (params.status) {
      where.status = params.status;
    }
    const [requests, total] = await orderRepository.findManyCancelRequests(
      where,
      params.skip,
      params.limit,
    );
    return {
      data: requests,
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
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
    if (!cancelReq)
      throw new AppError(ErrorMessages.CANCEL_REQUEST_NOT_FOUND, 404);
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
          assertPaymentStatusTransition(order.paymentStatus as PaymentStatus, "refunded");
        }
        assertOrderStatusTransition(order.status as OrderStatus, "cancelled");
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
          await tx.query(
            `INSERT INTO order_payment_history (order_id, status, method, amount)
             VALUES ($1, 'refunded', $2, $3)`,
            [cancelReq.orderId, order.paymentMethod, order.totalAfterDiscountAndShipping],
          );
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

  async submitReturnRequest(
    orderId: string,
    userId: string,
    input: { reasonCategory: string; description: string },
  ) {
    const order = await orderRepository.findOrderFirst({ id: orderId, userId });
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    if (order.status !== ORDER_STATUS.DELIVERED) {
      throw new AppError(ErrorMessages.ORDER_RETURN_NOT_DELIVERED, 400);
    }
    if (
      order.paymentStatus === "refunded" ||
      order.paymentStatus === "partial_refund"
    ) {
      throw new AppError(ErrorMessages.ORDER_RETURN_ALREADY_REFUNDED, 400);
    }
    if (order.paymentStatus !== "paid") {
      throw new AppError(ErrorMessages.ORDER_RETURN_PAYMENT_REQUIRED, 400);
    }
    assertWithinReturnWindow(order.deliveredAt);
    const existing = await orderRepository.findReturnRequestByOrderId(orderId);
    if (existing) {
      throw new AppError(ErrorMessages.ORDER_RETURN_REQUEST_EXISTS, 409);
    }

    const request = await orderRepository.runTransaction(async (tx) => {
      const req = await orderRepository.createReturnRequest(tx, {
        orderId,
        userId,
        reasonCategory: input.reasonCategory,
        description: input.description,
      });
      await orderRepository.updateOrder(tx, orderId, {
        hasReturnRequest: true,
      });
      await orderRepository.createOrderStatusHistory(tx, {
        orderId,
        status: ORDER_HISTORY_STATUS.RETURN_REQUESTED,
        note: input.description,
        updatedById: userId,
      });
      return req;
    });

    return {
      data: request,
      message: SuccessMessages.ORDER_RETURN_REQUEST_SUBMITTED,
      statusCode: 201,
    };
  },

  async listUserReturnRequests(userId: string) {
    const returnRequests =
      await orderRepository.findUserReturnRequests(userId);
    return {
      data: { returnRequests },
      message: SuccessMessages.ORDER_RETURN_REQUESTS_RETRIEVED,
    };
  },

  async listAdminReturnRequests(params: {
    skip: number;
    limit: number;
    status?: string;
  }) {
    const where: { status?: string } = {};
    if (params.status) where.status = params.status;
    const [requests, total] = await orderRepository.findManyReturnRequests(
      where,
      params.skip,
      params.limit,
    );
    return {
      data: requests,
      total,
      message: SuccessMessages.LIST_RETRIEVED_SUCCESSFULLY,
    };
  },

  async processReturnRequest(
    requestId: string,
    adminUserId: string,
    body: { status: "approved" | "rejected"; adminResponse?: string },
  ) {
    const { status, adminResponse } = body;
    const returnReq = await orderRepository.findReturnRequestById(requestId);
    if (!returnReq) {
      throw new AppError(ErrorMessages.RETURN_REQUEST_NOT_FOUND, 404);
    }
    if (returnReq.status !== "pending") {
      throw new AppError(ErrorMessages.RETURN_REQUEST_PROCESSED, 400);
    }
    const order = await orderRepository.findOrderById(returnReq.orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);

    await orderRepository.runTransaction(async (tx) => {
      const resolvedAt = status === "rejected" ? new Date() : null;
      await orderRepository.updateReturnRequest(tx, requestId, {
        status,
        adminResponse: adminResponse ?? null,
        resolvedAt,
      });
      if (status === "approved") {
        await orderRepository.createOrderStatusHistory(tx, {
          orderId: returnReq.orderId,
          status: ORDER_HISTORY_STATUS.RETURN_APPROVED,
          note: adminResponse ?? undefined,
          updatedById: adminUserId,
        });
      } else {
        await orderRepository.updateOrder(tx, returnReq.orderId, {
          hasReturnRequest: false,
        });
        await orderRepository.createOrderStatusHistory(tx, {
          orderId: returnReq.orderId,
          status: ORDER_HISTORY_STATUS.RETURN_REJECTED,
          note: adminResponse ?? undefined,
          updatedById: adminUserId,
        });
      }
    });

    return {
      data: null,
      message:
        status === "approved"
          ? SuccessMessages.ORDER_RETURN_REQUEST_APPROVED
          : SuccessMessages.ORDER_RETURN_REQUEST_REJECTED,
    };
  },

  async completePostDeliveryReturn(
    requestId: string,
    adminUserId: string,
    note?: string,
  ) {
    const returnReq = await orderRepository.findReturnRequestById(requestId);
    if (!returnReq) {
      throw new AppError(ErrorMessages.RETURN_REQUEST_NOT_FOUND, 404);
    }
    if (returnReq.status !== "approved") {
      throw new AppError(ErrorMessages.RETURN_REQUEST_NOT_APPROVED, 400);
    }
    const order = await orderRepository.findOrderById(returnReq.orderId);
    if (!order) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    if (order.status !== ORDER_STATUS.DELIVERED) {
      throw new AppError(ErrorMessages.ORDER_INVALID_STATE, 400);
    }
    if (order.paymentStatus !== "paid") {
      throw new AppError(ErrorMessages.ORDER_REFUND_PAID_ONLY, 400);
    }

    assertPaymentStatusTransition(order.paymentStatus as PaymentStatus, "refunded");

    await transitionOrder({
      orderId: returnReq.orderId,
      from: order.status as OrderStatus,
      to: ORDER_STATUS.REFUNDED,
      actorId: adminUserId,
      note: note ?? "Hoàn tất trả hàng sau giao — ghi nhận hoàn tiền",
      extra: { paymentStatus: "refunded" },
      after: async (tx) => {
        await tx.query(
          `INSERT INTO order_payment_history (order_id, status, method, amount) VALUES ($1, $2, $3, $4)`,
          [
            returnReq.orderId,
            "refunded",
            order.paymentMethod,
            order.totalAfterDiscountAndShipping,
          ],
        );
        await restoreInventoryIfDeducted(
          tx,
          returnReq.orderId,
          order.inventoryDeducted,
        );
        await releaseCouponOnCancel(tx, order.couponId, {
          userId: order.userId,
          resetUserCoupon: true,
        });
        await orderRepository.updateReturnRequest(tx, requestId, {
          status: "completed",
          resolvedAt: new Date(),
        });
        await orderRepository.updateOrder(tx, returnReq.orderId, {
          hasReturnRequest: false,
        });
      },
    });

    return {
      data: null,
      message: SuccessMessages.ORDER_RETURN_COMPLETED,
    };
  },

  async updateReturnTracking(
    requestId: string,
    userId: string,
    customerReturnTracking: string,
  ) {
    const returnReq = await orderRepository.findReturnRequestById(requestId);
    if (!returnReq) {
      throw new AppError(ErrorMessages.RETURN_REQUEST_NOT_FOUND, 404);
    }
    if (returnReq.userId !== userId) {
      throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
    }
    if (returnReq.status !== "approved") {
      throw new AppError(ErrorMessages.RETURN_REQUEST_TRACKING_INVALID, 400);
    }
    await orderRepository.runTransaction(async (tx) => {
      await orderRepository.updateReturnRequest(tx, requestId, {
        customerReturnTracking,
      });
      await orderRepository.createOrderStatusHistory(tx, {
        orderId: returnReq.orderId,
        status: ORDER_HISTORY_STATUS.RETURN_TRACKING,
        note: customerReturnTracking,
        updatedById: userId,
      });
    });
    return {
      data: null,
      message: SuccessMessages.ORDER_RETURN_TRACKING_UPDATED,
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
      const freshRows = await tx.query<{ payment_status: string; status: string }>(
        `SELECT payment_status, status FROM "order" WHERE order_id = $1`,
        [orderId],
      );
      const fresh = freshRows.rows[0];
      if (!fresh) throw new AppError(ErrorMessages.ORDER_NOT_FOUND, 404);
      if (fresh.payment_status === "failed") {
        assertPaymentStatusTransition(fresh.payment_status as PaymentStatus, "pending");
      }
      if (fresh.payment_status === "failed" || fresh.status === "cancelled") {
        await tx.query(
          `UPDATE "order" SET status = 'pending', payment_status = 'pending', cancelled_at = NULL, cancel_reason = NULL WHERE order_id = $1`,
          [orderId],
        );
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
