import type { PoolClient } from "pg";
import { pool } from "../config/database";
import { selectOne, selectList, execute, withTransaction } from "../config/sql-mapper";
import type {
  OrderEntity,
  OrderItemEntity,
  OrderStatusHistoryEntity,
  OrderPaymentHistoryEntity,
  PaymentTransactionEntity,
  CancelRequestEntity,
  ReturnRequestEntity,
  AddressEntity,
  VariantSizeEntity,
} from "../types/entities";
import type { OrderStatus } from "../common/constants/domain-values";
import { calcShippingFee } from "../common/constants/order.constants";

const NS = "OrderMapper";

export type OrderListFilter = {
  id?: string;
  userId?: string;
  shipperId?: string;
  status?: string;
  statusIn?: string[];
  paymentStatus?: string;
  shippingStatus?: string;
  code?: string;
};

export type OrderShipperPublic = {
  id: string;
  name: string;
  phone: string | null;
};

export type OrderWithItems = OrderEntity & {
  items: (OrderItemEntity & { variant?: unknown; size?: unknown; review?: unknown })[];
  user?: { id: string; name: string; email: string; phone?: string | null } | null;
  shipper?: OrderShipperPublic | null;
  statusHistory?: OrderStatusHistoryEntity[];
  paymentHistory?: OrderPaymentHistoryEntity[];
  paymentTransactions?: PaymentTransactionEntity[];
  cancelRequest?: CancelRequestEntity | null;
  returnRequest?: ReturnRequestEntity | null;
};

async function assembleOrderFull(order: OrderEntity, isAdmin: boolean): Promise<OrderWithItems> {
  const [items, statusHistory, paymentHistory, paymentTransactions, cancelRequest, returnRequest, user, shipper] = await Promise.all([
    pool.query<OrderItemEntity>(
      `SELECT order_item_id AS "id", order_id AS "orderId", variant_id AS "variantId",
              size_id AS "sizeId", product_name AS "productName", quantity, price, image
       FROM order_item WHERE order_id = $1`,
      [order.id]
    ).then(async (r) => {
      const rawItems = r.rows;
      if (!rawItems.length) return rawItems as unknown[];

      const variantIds = rawItems.map((i) => i.variantId);
      const sizeIds = rawItems.map((i) => i.sizeId);
      const [variants, sizes, reviews] = await Promise.all([
        pool.query(
          `SELECT v.variant_id AS "id", c.color_id AS "colorId", c.name AS "colorName", c.code AS "colorCode", c.type AS "colorType",
                  p.product_id AS "productId", p.name AS "productName2", p.slug AS "productSlug"
           FROM variant v
           JOIN color c ON v.color_id = c.color_id
           JOIN product p ON v.product_id = p.product_id
           WHERE v.variant_id = ANY($1)`,
          [variantIds]
        ).then((r2) => r2.rows),
        pool.query(
          `SELECT size_id AS "id", value, description FROM size WHERE size_id = ANY($1)`,
          [sizeIds]
        ).then((r2) => r2.rows),
        pool.query(
          `SELECT order_item_id AS "orderItemId", review_id AS "id", rating
           FROM review WHERE order_item_id = ANY($1) AND deleted_at IS NULL`,
          [rawItems.map((i) => i.id)]
        ).then((r2) => r2.rows),
      ]);
      type VRow = { id: string; colorId: string; colorName: string; colorCode: string; colorType: string; productId: string; productName2: string; productSlug: string };
      const varMap = new Map((variants as VRow[]).map((v) => [v.id, v]));
      const sizeMap = new Map(sizes.map((s: { id: string }) => [s.id, s]));
      const reviewMap = new Map(reviews.map((rev: { orderItemId: string }) => [rev.orderItemId, rev]));
      return rawItems.map((item) => ({
        ...item,
        variant: varMap.get(item.variantId) ? {
          id: item.variantId,
          color: { id: varMap.get(item.variantId)!.colorId, name: varMap.get(item.variantId)!.colorName, code: varMap.get(item.variantId)!.colorCode, type: varMap.get(item.variantId)!.colorType },
          product: { id: varMap.get(item.variantId)!.productId, name: varMap.get(item.variantId)!.productName2, slug: varMap.get(item.variantId)!.productSlug },
        } : null,
        size: sizeMap.get(item.sizeId) ?? null,
        review: reviewMap.get(item.id) ?? null,
      }));
    }),
    pool.query<OrderStatusHistoryEntity>(
      `SELECT order_status_history_id AS "id", order_id AS "orderId", status, note,
              updated_by_id AS "updatedById", updated_at AS "updatedAt"
       FROM order_status_history WHERE order_id = $1 ORDER BY updated_at ASC`,
      [order.id]
    ).then((r) => r.rows),
    pool.query<OrderPaymentHistoryEntity>(
      `SELECT order_payment_history_id AS "id", order_id AS "orderId", status,
              transaction_id AS "transactionId", amount, method,
              response_data AS "responseData", updated_at AS "updatedAt"
       FROM order_payment_history WHERE order_id = $1 ORDER BY updated_at ASC`,
      [order.id]
    ).then((r) => r.rows),
    pool.query<PaymentTransactionEntity>(
      `SELECT payment_transaction_id AS "id", order_id AS "orderId", gateway,
              gateway_txn_ref AS "gatewayTxnRef", transaction_no AS "transactionNo",
              amount, status, response_code AS "responseCode",
              raw_response AS "rawResponse", created_at AS "createdAt"
       FROM payment_transaction WHERE order_id = $1 ORDER BY created_at DESC`,
      [order.id]
    ).then((r) => r.rows),
    pool.query<CancelRequestEntity>(
      `SELECT cancel_request_id AS "id", order_id AS "orderId", user_id AS "userId",
              reason, status, admin_response AS "adminResponse",
              resolved_at AS "resolvedAt", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM cancel_request WHERE order_id = $1 LIMIT 1`,
      [order.id]
    ).then((r) => r.rows[0] ?? null),
    pool.query<ReturnRequestEntity>(
      `SELECT return_request_id AS "id", order_id AS "orderId", user_id AS "userId",
              reason_category AS "reasonCategory", description,
              status, admin_response AS "adminResponse",
              customer_return_tracking AS "customerReturnTracking",
              resolved_at AS "resolvedAt", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM return_request WHERE order_id = $1 LIMIT 1`,
      [order.id],
    ).then((r) => r.rows[0] ?? null),
    isAdmin
      ? pool.query<{ id: string; name: string; email: string; phone?: string }>(
          `SELECT user_id AS "id", name, email, phone FROM "user" WHERE user_id = $1 LIMIT 1`,
          [order.userId]
        ).then((r) => r.rows[0] ?? null)
      : Promise.resolve(null),
    order.shipperId
      ? pool.query<OrderShipperPublic>(
          `SELECT user_id AS "id", name, phone FROM "user" WHERE user_id = $1 LIMIT 1`,
          [order.shipperId],
        ).then((r) => r.rows[0] ?? null)
      : Promise.resolve(null),
  ]);

  return {
    ...order,
    items: items as (OrderItemEntity & { variant?: unknown; size?: unknown; review?: unknown })[],
    statusHistory,
    paymentHistory,
    paymentTransactions,
    cancelRequest,
    returnRequest,
    user,
    shipper,
  };
}

export const orderRepository = {
  findManyOrders(filter: OrderListFilter, skip: number, limit: number, isAdmin: boolean) {
    return selectList<OrderEntity>(NS, "findMany", {
      userId: filter.userId ?? null,
      shipperId: filter.shipperId ?? null,
      status: filter.status ?? null,
      statusIn: filter.statusIn ?? null,
      paymentStatus: filter.paymentStatus ?? null,
      shippingStatus: filter.shippingStatus ?? null,
      code: filter.code ?? null,
      limit,
      offset: skip,
    }).then(async (orders) => {
      if (!orders.length) return orders as OrderWithItems[];
      const userIds = isAdmin ? [...new Set(orders.map((o) => o.userId))] : [];
      const shipperIds = [...new Set(orders.map((o) => o.shipperId).filter((id): id is string => Boolean(id)))];
      const [orderItems, users, shippers] = await Promise.all([
        pool.query<OrderItemEntity>(
          `SELECT order_item_id AS "id", order_id AS "orderId", variant_id AS "variantId",
                  size_id AS "sizeId", product_name AS "productName", quantity, price, image
           FROM order_item WHERE order_id = ANY($1) LIMIT ${orders.length * 3}`,
          [orders.map((o) => o.id)]
        ).then((r) => r.rows),
        userIds.length
          ? pool.query<{ id: string; name: string; email: string }>(
              `SELECT user_id AS "id", name, email FROM "user" WHERE user_id = ANY($1)`, [userIds]
            ).then((r) => r.rows)
          : Promise.resolve([] as { id: string; name: string; email: string }[]),
        shipperIds.length
          ? pool.query<OrderShipperPublic>(
              `SELECT user_id AS "id", name, phone FROM "user" WHERE user_id = ANY($1)`,
              [shipperIds],
            ).then((r) => r.rows)
          : Promise.resolve([] as OrderShipperPublic[]),
      ]);
      const itemsByOrder = new Map<string, OrderItemEntity[]>();
      for (const item of orderItems) {
        if (!itemsByOrder.has(item.orderId)) itemsByOrder.set(item.orderId, []);
        itemsByOrder.get(item.orderId)!.push(item);
      }
      const userMap = new Map(users.map((u) => [u.id, u]));
      const shipperMap = new Map(shippers.map((s) => [s.id, s]));
      return orders.map((o) => ({
        ...o,
        items: itemsByOrder.get(o.id) ?? [],
        user: isAdmin ? (userMap.get(o.userId) ?? null) : undefined,
        shipper: o.shipperId ? (shipperMap.get(o.shipperId) ?? null) : null,
      })) as OrderWithItems[];
    });
  },

  countOrders(filter: OrderListFilter) {
    return selectOne<{ count: string }>(NS, "countMany", {
      userId: filter.userId ?? null,
      shipperId: filter.shipperId ?? null,
      status: filter.status ?? null,
      statusIn: filter.statusIn ?? null,
      paymentStatus: filter.paymentStatus ?? null,
      shippingStatus: filter.shippingStatus ?? null,
      code: filter.code ?? null,
    }).then((r) => Number(r?.count ?? 0));
  },

  findAddressForUser(addressId: string, userId: string) {
    return selectOne<AddressEntity>(NS, "findAddressForUser", { addressId, userId });
  },

  async findCartWithSelectedItems(userId: string) {
    const cart = await pool.query<{ id: string; userId: string }>(
      `SELECT cart_id AS "id", user_id AS "userId" FROM cart WHERE user_id = $1`, [userId]
    ).then((r) => r.rows[0] ?? null);
    if (!cart) return null;

    const items = await pool.query(
      `SELECT ci.cart_item_id AS "id", ci.variant_id AS "variantId", ci.size_id AS "sizeId",
              ci.quantity, ci.price, ci.product_name AS "productName",
              COALESCE(NULLIF(ci.image, ''), vi.url, pi.url, '') AS "image",
              v.product_id AS "vProductId",
              p.name AS "productNameStr",
              s.size_id AS "sId", s.value AS "sValue", s.type AS "sType",
              vs.quantity AS "vsQty"
       FROM cart_item ci
       JOIN variant v ON ci.variant_id = v.variant_id
       JOIN product p ON v.product_id = p.product_id
       LEFT JOIN variant_image vi ON v.variant_id = vi.variant_id AND vi.is_main = true
       LEFT JOIN product_image pi ON p.product_id = pi.product_id AND pi.is_main = true
       JOIN size s ON ci.size_id = s.size_id
       LEFT JOIN variant_size vs ON v.variant_id = vs.variant_id AND ci.size_id = vs.size_id
       WHERE ci.cart_id = $1 AND ci.is_selected = true`,
      [cart.id]
    ).then((r) => r.rows);

    return { ...cart, items };
  },

  findOrderFirst(where: OrderListFilter) {
    return selectOne<OrderEntity>(NS, "findFirst", {
      id: where.id ?? null,
      userId: where.userId ?? null,
      code: where.code ?? null,
    });
  },

  async findOrderByIdForDetail(where: { id?: string; userId?: string }, isAdmin: boolean) {
    const order = await selectOne<OrderEntity>(NS, "findFirst", {
      id: where.id ?? null,
      userId: where.userId ?? null,
      code: null,
    });
    if (!order) return null;
    return assembleOrderFull(order, isAdmin);
  },

  findCancelRequestByOrderId(orderId: string) {
    return selectOne<CancelRequestEntity>(NS, "findCancelRequestByOrderId", { orderId });
  },

  async findUserCancelRequests(userId: string) {
    const rows = await selectList<
      CancelRequestEntity & {
        orderCode: string;
        orderStatus: string;
        orderTotal: number;
        orderPaymentMethod?: string;
        orderPaymentStatus?: string;
        orderCreatedAt?: Date;
      }
    >(NS, "findUserCancelRequests", { userId });
    const paymentMethodLabel = (method: unknown) =>
      String(method).toLowerCase() === "vnpay" ? "VNPAY" : "COD";
    return rows.map((r) => ({
      id: r.id,
      orderId: r.orderId,
      userId: r.userId,
      reason: r.reason,
      status: r.status,
      adminResponse: r.adminResponse,
      resolvedAt: r.resolvedAt,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      order: {
        id: r.orderId,
        code: r.orderCode,
        status: r.orderStatus,
        totalAfterDiscountAndShipping: r.orderTotal,
        createdAt: r.orderCreatedAt,
        payment: {
          method: paymentMethodLabel(r.orderPaymentMethod),
          paymentStatus: r.orderPaymentStatus ?? "unpaid",
        },
      },
      user: { name: "", email: "" },
    }));
  },

  findOrderById(id: string) {
    return selectOne<OrderEntity>(NS, "findById", { id });
  },

  async findManyCancelRequests(where: { status?: string }, skip: number, limit: number) {
    const param = { status: where.status ?? null, limit, offset: skip };
    const [rows, cnt] = await Promise.all([
      selectList<CancelRequestEntity & Record<string, unknown>>(NS, "findManyCancelRequests", param),
      selectOne<{ count: string }>(NS, "countCancelRequests", param),
    ]);
    const paymentMethodLabel = (method: unknown) =>
      String(method).toLowerCase() === "vnpay" ? "VNPAY" : "COD";
    const items = rows.map((r) => ({
      id: r.id,
      orderId: r.orderId,
      userId: r.userId,
      reason: r.reason,
      status: r.status,
      adminResponse: r.adminResponse,
      resolvedAt: r.resolvedAt,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      order: {
        id: r.orderId,
        code: r.orderCode,
        status: r.orderStatus,
        totalAfterDiscountAndShipping: r.orderTotal,
        createdAt: r.orderCreatedAt,
        payment: {
          method: paymentMethodLabel(r.orderPaymentMethod),
          paymentStatus: String(r.orderPaymentStatus ?? "unpaid"),
        },
        user: { name: r.userName, email: r.userEmail },
      },
      user: {
        id: r.userId,
        name: r.userName,
        email: r.userEmail,
        phone: r.userPhone,
        avatarUrl: r.userAvatarUrl,
      },
    }));
    return [items, Number(cnt?.count ?? 0)] as [typeof items, number];
  },

  countCancelRequests(where: { status?: string }) {
    return selectOne<{ count: string }>(NS, "countCancelRequests", { status: where.status ?? null })
      .then((r) => Number(r?.count ?? 0));
  },

  findCancelRequestById(id: string) {
    return selectOne<CancelRequestEntity>(NS, "findCancelRequestById", { id });
  },

  findReturnRequestByOrderId(orderId: string) {
    return selectOne<ReturnRequestEntity>(NS, "findReturnRequestByOrderId", {
      orderId,
    });
  },

  findReturnRequestById(id: string) {
    return selectOne<ReturnRequestEntity>(NS, "findReturnRequestById", { id });
  },

  async findUserReturnRequests(userId: string) {
    const rows = await selectList<
      ReturnRequestEntity & {
        orderCode: string;
        orderStatus: string;
        orderTotal: number;
      }
    >(NS, "findUserReturnRequests", { userId });
    return rows.map((r) => ({
      ...r,
      order: {
        id: r.orderId,
        code: r.orderCode,
        status: r.orderStatus,
        totalAfterDiscountAndShipping: r.orderTotal,
      },
    }));
  },

  async findManyReturnRequests(
    where: { status?: string },
    skip: number,
    limit: number,
  ) {
    const param = { status: where.status ?? null, limit, offset: skip };
    const [rows, cnt] = await Promise.all([
      selectList<ReturnRequestEntity & Record<string, unknown>>(
        NS,
        "findManyReturnRequests",
        param,
      ),
      selectOne<{ count: string }>(NS, "countReturnRequests", param),
    ]);
    const paymentMethodLabel = (method: unknown) =>
      String(method).toLowerCase() === "vnpay" ? "VNPAY" : "COD";
    const items = rows.map((r) => ({
      id: r.id,
      orderId: r.orderId,
      userId: r.userId,
      reasonCategory: r.reasonCategory,
      description: r.description,
      status: r.status,
      adminResponse: r.adminResponse,
      customerReturnTracking: r.customerReturnTracking,
      resolvedAt: r.resolvedAt,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      order: {
        id: r.orderId,
        code: r.orderCode,
        status: r.orderStatus,
        totalAfterDiscountAndShipping: r.orderTotal,
        payment: {
          method: paymentMethodLabel(r.orderPaymentMethod),
          paymentStatus: r.orderPaymentStatus,
        },
        createdAt: r.orderCreatedAt,
        user: { name: r.userName, email: r.userEmail },
      },
      user: {
        id: r.userId,
        name: r.userName,
        email: r.userEmail,
        phone: r.userPhone,
        avatarUrl: r.userAvatarUrl,
      },
    }));
    return [items, Number(cnt?.count ?? 0)] as [typeof items, number];
  },

  countReturnRequests(where: { status?: string }) {
    return selectOne<{ count: string }>(NS, "countReturnRequests", {
      status: where.status ?? null,
    }).then((r) => Number(r?.count ?? 0));
  },

  findOrderEligibleForRepay(id: string, userId: string) {
    return selectOne<OrderEntity>(NS, "findOrderEligibleForRepay", { id, userId });
  },

  findVariantSize(tx: PoolClient, variantId: string, sizeId: string) {
    return tx.query<VariantSizeEntity>(
      `SELECT variant_size_id AS "id", variant_id AS "variantId", size_id AS "sizeId",
              quantity, sku, is_size_available AS "isSizeAvailable"
       FROM variant_size WHERE variant_id = $1 AND size_id = $2 LIMIT 1`,
      [variantId, sizeId],
    ).then((r) => r.rows[0] ?? null);
  },

  async createOrderInTransaction(tx: PoolClient, data: Partial<OrderEntity> & { items?: Partial<OrderItemEntity>[] }) {
    const res = await tx.query<{ id: string }>(
      `INSERT INTO "order" (
        code, user_id, shipping_name, shipping_phone,
        shipping_province, shipping_district, shipping_ward, shipping_detail,
        note, sub_total, shipping_fee, discount, total_after_discount_and_shipping,
        status, shipping_status, coupon_id, coupon_code, coupon_type, coupon_value,
        coupon_max_discount, payment_method, payment_status, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
        $14, $15, $16, $17, $18, $19, $20, $21, $22, NOW()
      ) RETURNING order_id AS "id"`,
      [
        data.code, data.userId, data.shippingName, data.shippingPhone,
        data.shippingProvince, data.shippingDistrict, data.shippingWard, data.shippingDetail,
        data.note ?? null,
        data.subTotal,
        data.shippingFee ?? calcShippingFee(Number(data.subTotal ?? 0)),
        data.discount ?? 0,
        data.totalAfterDiscountAndShipping, data.status ?? 'pending',
        data.shippingStatus ?? 'pending', data.couponId ?? null, data.couponCode ?? null,
        data.couponType ?? null, data.couponValue ?? null, data.couponMaxDiscount ?? null,
        data.paymentMethod, data.paymentStatus ?? 'unpaid',
      ],
    );
    const orderId = res.rows[0].id;

    const orderItems: OrderItemEntity[] = [];
    if (data.items) {
      for (const item of data.items) {
        const iRes = await tx.query<OrderItemEntity>(
          `INSERT INTO order_item (order_id, variant_id, size_id, product_name, quantity, price, image)
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING order_item_id AS "id", order_id AS "orderId", variant_id AS "variantId",
                     size_id AS "sizeId", product_name AS "productName", quantity, price, image`,
          [
            orderId,
            item.variantId,
            item.sizeId,
            item.productName,
            item.quantity,
            item.price,
            item.image ?? "",
          ],
        );
        orderItems.push(iRes.rows[0]);
      }
    }
    return { id: orderId, items: orderItems };
  },

  decrementVariantSize(tx: PoolClient, variantId: string, sizeId: string, quantity: number) {
    return tx.query(
      `UPDATE variant_size SET quantity = quantity - $1 WHERE variant_id = $2 AND size_id = $3`,
      [quantity, variantId, sizeId],
    );
  },

  incrementCouponUses(tx: PoolClient, couponId: string) {
    return tx.query(`UPDATE coupon SET current_uses = current_uses + 1, updated_at = NOW() WHERE coupon_id = $1`, [couponId]);
  },

  markUserCouponUsed(tx: PoolClient, userId: string, couponId: string) {
    return tx.query(
      `UPDATE user_coupon SET is_used = true, used_at = NOW() WHERE user_id = $1 AND coupon_id = $2`,
      [userId, couponId],
    );
  },

  deleteSelectedCartItems(tx: PoolClient, cartId: string) {
    return tx.query(`DELETE FROM cart_item WHERE cart_id = $1 AND is_selected = true`, [cartId]);
  },

  setOrderInventoryDeducted(tx: PoolClient, orderId: string) {
    return tx.query(`UPDATE "order" SET inventory_deducted = true, updated_at = NOW() WHERE order_id = $1`, [orderId]);
  },

  async findOrderFullAfterCreate(orderId: string) {
    const order = await selectOne<OrderEntity>(NS, "findById", { id: orderId });
    if (!order) return null;
    const [items, statusHistory, paymentTransactions] = await Promise.all([
      pool.query<OrderItemEntity & Record<string, unknown>>(
        `SELECT oi.order_item_id AS "id", oi.order_id AS "orderId",
                oi.variant_id AS "variantId", oi.size_id AS "sizeId",
                oi.product_name AS "productName", oi.quantity, oi.price, oi.image,
                c.color_id AS "colorId", c.name AS "colorName", c.code AS "colorCode", c.type AS "colorType",
                p.product_id AS "productId2", p.name AS "productName2", p.slug AS "productSlug",
                s.size_id AS "sId", s.value AS "sValue", s.description AS "sDesc"
         FROM order_item oi
         JOIN variant v ON oi.variant_id = v.variant_id
         JOIN color c ON v.color_id = c.color_id
         JOIN product p ON v.product_id = p.product_id
         JOIN size s ON oi.size_id = s.size_id
         WHERE oi.order_id = $1`,
        [orderId]
      ).then((r) => r.rows.map((row) => ({
        ...row,
        variant: { id: row.variantId, color: { id: row.colorId, name: row.colorName, code: row.colorCode, type: row.colorType }, product: { id: row.productId2, name: row.productName2, slug: row.productSlug } },
        size: { id: row.sId, value: row.sValue, description: row.sDesc },
      }))),
      pool.query<OrderStatusHistoryEntity>(
        `SELECT order_status_history_id AS "id", order_id AS "orderId", status, note, updated_by_id AS "updatedById", updated_at AS "updatedAt"
         FROM order_status_history WHERE order_id = $1`, [orderId]
      ).then((r) => r.rows),
      pool.query<PaymentTransactionEntity>(
        `SELECT payment_transaction_id AS "id", order_id AS "orderId", gateway,
                gateway_txn_ref AS "gatewayTxnRef", transaction_no AS "transactionNo",
                amount, status, created_at AS "createdAt"
         FROM payment_transaction WHERE order_id = $1 ORDER BY created_at DESC`, [orderId]
      ).then((r) => r.rows),
    ]);
    return { ...order, items, statusHistory, paymentTransactions };
  },

  findOrderItems(tx: PoolClient, orderId: string) {
    return tx.query<OrderItemEntity>(
      `SELECT order_item_id AS "id", order_id AS "orderId", variant_id AS "variantId",
              size_id AS "sizeId", product_name AS "productName", quantity, price, image
       FROM order_item WHERE order_id = $1`,
      [orderId],
    ).then((r) => r.rows);
  },

  incrementVariantSize(tx: PoolClient, variantId: string, sizeId: string, quantity: number) {
    return tx.query(
      `UPDATE variant_size SET quantity = quantity + $1 WHERE variant_id = $2 AND size_id = $3`,
      [quantity, variantId, sizeId],
    );
  },

  decrementCouponUses(tx: PoolClient, couponId: string) {
    return tx.query(`UPDATE coupon SET current_uses = current_uses - 1, updated_at = NOW() WHERE coupon_id = $1`, [couponId]);
  },

  resetUserCouponsForOrder(tx: PoolClient, userId: string, couponId: string) {
    return tx.query(
      `UPDATE user_coupon SET is_used = false, used_at = NULL WHERE user_id = $1 AND coupon_id = $2`,
      [userId, couponId],
    );
  },

  updateOrder(tx: PoolClient, id: string, data: Record<string, unknown>) {
    const setClauses: string[] = ["updated_at = NOW()"];
    const values: unknown[] = [];
    let idx = 1;
    const colMap: Record<string, string> = {
      status: "status", shippingStatus: "shipping_status", paymentStatus: "payment_status",
      paymentTransactionId: "payment_transaction_id", paidAt: "paid_at",
      deliveredAt: "delivered_at", confirmedAt: "confirmed_at", shippingAt: "shipping_at",
      cancelledAt: "cancelled_at", cancelReason: "cancel_reason",
      hasCancelRequest: "has_cancel_request",
      hasReturnRequest: "has_return_request",
      inventoryDeducted: "inventory_deducted",
      shipperId: "shipper_id", assignedAt: "assigned_at", pickedUpAt: "picked_up_at",
      pickupProofUrl: "pickup_proof_url", deliveryProofUrl: "delivery_proof_url",
      deliveryFailedAt: "delivery_failed_at", deliveryFailReason: "delivery_fail_reason",
    };
    for (const [key, val] of Object.entries(data)) {
      if (val === undefined) continue;
      const col = colMap[key];
      if (col) { setClauses.push(`${col} = $${idx++}`); values.push(val); }
    }
    values.push(id);
    return tx.query(`UPDATE "order" SET ${setClauses.join(", ")} WHERE order_id = $${idx}`, values);
  },

  async findShipperCodReconciliation(
    shipperId: string,
    from: string,
    to: string,
  ) {
    const result = await pool.query<{
      totalOrders: number;
      totalAmount: string;
      orders: Array<{
        id: string;
        code: string;
        customerName: string;
        deliveredAt: string;
        amount: string;
      }>;
    }>(
      `WITH cod_orders AS (
         SELECT o.order_id AS id, o.code, o.shipping_name AS "customerName",
                o.delivered_at AT TIME ZONE 'UTC' AS "deliveredAt",
                o.total_after_discount_and_shipping AS amount
         FROM "order" o
         WHERE o.shipper_id = $1
           AND o.status = 'delivered'
           AND o.payment_method = 'cod'
           AND o.payment_status = 'paid'
           -- Dates selected in the interface follow Vietnam time; DB timestamps are UTC without timezone.
           AND o.delivered_at >= ($2::date::timestamp - INTERVAL '7 hours')
           AND o.delivered_at < (($3::date + INTERVAL '1 day')::timestamp - INTERVAL '7 hours')
       )
       SELECT COUNT(*)::int AS "totalOrders",
              COALESCE(SUM(amount), 0)::text AS "totalAmount",
              COALESCE(
                json_agg(
                  json_build_object(
                    'id', id,
                    'code', code,
                    'customerName', "customerName",
                    'deliveredAt', "deliveredAt",
                    'amount', amount
                  )
                  ORDER BY "deliveredAt" DESC
                ),
                '[]'::json
              ) AS orders
       FROM cod_orders`,
      [shipperId, from, to],
    );
    return result.rows[0];
  },

  async updateOrderStatusWithHistory(
    orderId: string,
    orderUpdate: Record<string, unknown>,
    history: { status: OrderStatus; note?: string | null; updatedById: string },
  ) {
    return withTransaction(async (tx: PoolClient) => {
      await pool.query(
        `UPDATE "order" SET status = $1, updated_at = NOW() WHERE order_id = $2`,
        [orderUpdate.status ?? history.status, orderId],
      );
      await tx.query(
        `INSERT INTO order_status_history (order_id, status, note, updated_by_id)
         VALUES ($1, $2, $3, $4)`,
        [orderId, history.status, history.note ?? null, history.updatedById],
      );
    });
  },

  createOrderStatusHistory(tx: PoolClient, data: { orderId: string; status: string; note?: string | null; updatedById?: string | null }) {
    return tx.query(
      `INSERT INTO order_status_history (order_id, status, note, updated_by_id) VALUES ($1, $2, $3, $4)`,
      [data.orderId, data.status, data.note ?? null, data.updatedById ?? null],
    );
  },

  createCancelRequest(tx: PoolClient, data: { orderId: string; userId: string; reason: string }) {
    return tx.query<CancelRequestEntity>(
      `INSERT INTO cancel_request (order_id, user_id, reason, status, updated_at)
       VALUES ($1, $2, $3, 'pending', NOW())
       RETURNING cancel_request_id AS "id", order_id AS "orderId", user_id AS "userId",
                 reason, status, admin_response AS "adminResponse",
                 resolved_at AS "resolvedAt", created_at AS "createdAt", updated_at AS "updatedAt"`,
      [data.orderId, data.userId, data.reason],
    ).then((r) => r.rows[0]);
  },

  updateCancelRequest(tx: PoolClient, id: string, data: Record<string, unknown>) {
    const setClauses: string[] = ["updated_at = NOW()"];
    const values: unknown[] = [];
    let idx = 1;
    if (data.status) { setClauses.push(`status = $${idx++}`); values.push(data.status); }
    if (data.adminResponse !== undefined) { setClauses.push(`admin_response = $${idx++}`); values.push(data.adminResponse); }
    if (data.resolvedAt !== undefined) { setClauses.push(`resolved_at = $${idx++}`); values.push(data.resolvedAt); }
    values.push(id);
    return tx.query(`UPDATE cancel_request SET ${setClauses.join(", ")} WHERE cancel_request_id = $${idx}`, values);
  },

  createReturnRequest(
    tx: PoolClient,
    data: {
      orderId: string;
      userId: string;
      reasonCategory: string;
      description: string;
    },
  ) {
    return tx
      .query<ReturnRequestEntity>(
        `INSERT INTO return_request (
           order_id, user_id, reason_category, description, status, updated_at
         )
         VALUES ($1, $2, $3, $4, 'pending', NOW())
         RETURNING return_request_id AS "id", order_id AS "orderId", user_id AS "userId",
                   reason_category AS "reasonCategory", description,
                   status, admin_response AS "adminResponse",
                   customer_return_tracking AS "customerReturnTracking",
                   resolved_at AS "resolvedAt", created_at AS "createdAt", updated_at AS "updatedAt"`,
        [data.orderId, data.userId, data.reasonCategory, data.description],
      )
      .then((r) => r.rows[0]);
  },

  updateReturnRequest(tx: PoolClient, id: string, data: Record<string, unknown>) {
    const setClauses: string[] = ["updated_at = NOW()"];
    const values: unknown[] = [];
    let idx = 1;
    if (data.status) {
      setClauses.push(`status = $${idx++}`);
      values.push(data.status);
    }
    if (data.adminResponse !== undefined) {
      setClauses.push(`admin_response = $${idx++}`);
      values.push(data.adminResponse);
    }
    if (data.customerReturnTracking !== undefined) {
      setClauses.push(`customer_return_tracking = $${idx++}`);
      values.push(data.customerReturnTracking);
    }
    if (data.resolvedAt !== undefined) {
      setClauses.push(`resolved_at = $${idx++}`);
      values.push(data.resolvedAt);
    }
    values.push(id);
    return tx.query(
      `UPDATE return_request SET ${setClauses.join(", ")} WHERE return_request_id = $${idx}`,
      values,
    );
  },

  async updateOrderPaymentAndHistory(
    orderId: string,
    paymentUpdate: Record<string, unknown>,
    historyData: { orderId: string; status: string; transactionId?: string | null; amount?: number | null; method?: string | null; responseData?: unknown },
  ) {
    const setClauses: string[] = ["updated_at = NOW()"];
    const values: unknown[] = [];
    let idx = 1;
    const colMap: Record<string, string> = { paymentStatus: "payment_status", paymentTransactionId: "payment_transaction_id", paidAt: "paid_at", status: "status" };
    for (const [key, val] of Object.entries(paymentUpdate)) {
      const col = colMap[key];
      if (col && val !== undefined) { setClauses.push(`${col} = $${idx++}`); values.push(val); }
    }
    values.push(orderId);

    await pool.query(`UPDATE "order" SET ${setClauses.join(", ")} WHERE order_id = $${idx}`, values);
    await pool.query(
      `INSERT INTO order_payment_history (order_id, status, transaction_id, amount, method, response_data)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [historyData.orderId, historyData.status, historyData.transactionId ?? null, historyData.amount ?? null, historyData.method ?? null, historyData.responseData ? JSON.stringify(historyData.responseData) : null],
    );
  },

  async createPaymentTransaction(tx: PoolClient, data: Partial<PaymentTransactionEntity>) {
    const res = await tx.query<PaymentTransactionEntity>(
      `INSERT INTO payment_transaction (order_id, gateway, gateway_txn_ref, transaction_no, amount, status, response_code, raw_response)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING payment_transaction_id AS "id", order_id AS "orderId", gateway,
                 gateway_txn_ref AS "gatewayTxnRef", transaction_no AS "transactionNo",
                 amount, status, response_code AS "responseCode",
                 raw_response AS "rawResponse", created_at AS "createdAt"`,
      [data.orderId, data.gateway, data.gatewayTxnRef ?? null, data.transactionNo ?? null, data.amount, data.status ?? 'pending', data.responseCode ?? null, data.rawResponse ? JSON.stringify(data.rawResponse) : null],
    );
    return res.rows[0];
  },

  updatePaymentTransaction(tx: PoolClient, id: string, data: Partial<PaymentTransactionEntity>) {
    const setClauses: string[] = [];
    const values: unknown[] = [];
    let idx = 1;
    if (data.status) { setClauses.push(`status = $${idx++}`); values.push(data.status); }
    if (data.transactionNo) { setClauses.push(`transaction_no = $${idx++}`); values.push(data.transactionNo); }
    if (data.responseCode) { setClauses.push(`response_code = $${idx++}`); values.push(data.responseCode); }
    if (data.rawResponse) { setClauses.push(`raw_response = $${idx++}`); values.push(JSON.stringify(data.rawResponse)); }
    if (!setClauses.length) return Promise.resolve();
    values.push(id);
    return tx.query(`UPDATE payment_transaction SET ${setClauses.join(", ")} WHERE payment_transaction_id = $${idx}`, values);
  },

  findLatestPendingVnpayTransaction(orderId: string) {
    return selectOne<PaymentTransactionEntity>(NS, "findLatestPendingVnpayTransaction", { orderId });
  },

  runTransaction<T>(fn: (tx: PoolClient) => Promise<T>) {
    return withTransaction(fn);
  },
};
