import { pool } from "../config/database";
import { selectOne, selectList } from "../config/sql-mapper";
import type { ChatMessageRole } from "../common/constants/chat.constants";
import type { ChatSessionEntity, ChatMessageEntity } from "../types/entities";
import { productSearchRepository } from "./product-search.repository";

const CANDIDATE_POOL_SIZE = 40;
const USER_CONTEXT_ORDER_LIMIT = 5;
const USER_CONTEXT_WISHLIST_LIMIT = 10;

export type UserAiContext = {
  recentOrderProductIds: string[];
  wishlistProductIds: string[];
  cartProductIds: string[];
  categoryIds: string[];
  brandIds: string[];
};

export const aiRepository = {
  async getUserContext(userId: string): Promise<UserAiContext> {
    const [orderRows, wishlistRows, cartRows] = await Promise.all([
      pool.query<{ productId: string; categoryId: string; brandId: string }>(
        `SELECT v.product_id AS "productId", p.category_id AS "categoryId", p.brand_id AS "brandId"
         FROM "order" o
         JOIN order_item oi ON o.order_id = oi.order_id
         JOIN variant v ON oi.variant_id = v.variant_id
         JOIN product p ON v.product_id = p.product_id
         WHERE o.user_id = $1
           AND o.status IN ('delivered', 'delivering', 'confirmed', 'preparing', 'awaiting_shipper', 'picked_up')
         GROUP BY v.product_id, p.category_id, p.brand_id
         ORDER BY MAX(o.created_at) DESC
         LIMIT ${USER_CONTEXT_ORDER_LIMIT * 5}`,
        [userId],
      ).then((r) => r.rows),
      pool.query<{ productId: string; categoryId: string; brandId: string }>(
        `SELECT w.product_id AS "productId", p.category_id AS "categoryId", p.brand_id AS "brandId"
         FROM wishlist w
         JOIN product p ON w.product_id = p.product_id
         WHERE w.user_id = $1
         ORDER BY w.added_at DESC
         LIMIT ${USER_CONTEXT_WISHLIST_LIMIT}`,
        [userId],
      ).then((r) => r.rows),
      pool.query<{ productId: string; categoryId: string; brandId: string }>(
        `SELECT DISTINCT v.product_id AS "productId", p.category_id AS "categoryId", p.brand_id AS "brandId"
         FROM cart c
         JOIN cart_item ci ON c.cart_id = ci.cart_id
         JOIN variant v ON ci.variant_id = v.variant_id
         JOIN product p ON v.product_id = p.product_id
         WHERE c.user_id = $1`,
        [userId],
      ).then((r) => r.rows),
    ]);

    const categoryIds = new Set<string>();
    const brandIds = new Set<string>();

    for (const row of [...orderRows, ...wishlistRows, ...cartRows]) {
      categoryIds.add(row.categoryId);
      brandIds.add(row.brandId);
    }

    return {
      recentOrderProductIds: [...new Set(orderRows.map((r) => r.productId))],
      wishlistProductIds: wishlistRows.map((r) => r.productId),
      cartProductIds: [...new Set(cartRows.map((r) => r.productId))],
      categoryIds: [...categoryIds],
      brandIds: [...brandIds],
    };
  },

  async findCandidateProducts(options: {
    excludeProductIds?: string[];
    categoryIds?: string[];
    brandIds?: string[];
    searchTerm?: string;
    limit?: number;
  }) {
    const limit = options.limit ?? CANDIDATE_POOL_SIZE;
    const exclude = options.excludeProductIds ?? [];

    if (options.searchTerm?.trim()) {
      const ftsHits = await productSearchRepository.searchByFullText(options.searchTerm.trim(), limit);
      if (ftsHits.length) {
        const ids = ftsHits.map((h) => h.id).filter((id) => !exclude.includes(id));
        if (ids.length) return ftsHits.filter((h) => ids.includes(h.id));
      }
    }

    const andClauses: string[] = [
      "p.deleted_at IS NULL",
      "p.is_active = true",
    ];
    const params: unknown[] = [];
    let idx = 1;

    if (exclude.length) {
      andClauses.push(`p.product_id != ALL($${idx++}::text[])`);
      params.push(exclude);
    }

    if (options.categoryIds?.length || options.brandIds?.length) {
      const orParts: string[] = [];
      if (options.categoryIds?.length) {
        orParts.push(`p.category_id = ANY($${idx++}::text[])`);
        params.push(options.categoryIds);
      }
      if (options.brandIds?.length) {
        orParts.push(`p.brand_id = ANY($${idx++}::text[])`);
        params.push(options.brandIds);
      }
      andClauses.push(`(${orParts.join(" OR ")})`);
    }

    params.push(limit);
    const rows = await pool.query<{
      id: string; name: string; slug: string; rating: number;
      categoryId: string; brandId: string;
      categoryName: string; brandName: string;
      price: number; percentDiscount: number;
    }>(
      `SELECT p.product_id AS "id", p.name, p.slug, p.rating,
              p.category_id AS "categoryId", p.brand_id AS "brandId",
              cat.name AS "categoryName", br.name AS "brandName",
              v.price, v.percent_discount AS "percentDiscount"
       FROM product p
       JOIN category cat ON p.category_id = cat.category_id
       JOIN brand br ON p.brand_id = br.brand_id
       LEFT JOIN LATERAL (
         SELECT price, percent_discount FROM variant
         WHERE product_id = p.product_id AND deleted_at IS NULL AND is_active = true
         LIMIT 1
       ) v ON true
       WHERE ${andClauses.join(" AND ")}
       ORDER BY p.rating DESC, p.num_reviews DESC, p.created_at DESC
       LIMIT $${idx}`,
      params,
    ).then((r) => r.rows);

    const mapped = rows.map((row) => ({
      id: row.id, name: row.name, slug: row.slug, rating: Number(row.rating),
      category: { name: row.categoryName },
      brand: { name: row.brandName },
      variants: row.price != null ? [{ price: Number(row.price), percentDiscount: row.percentDiscount }] : [],
      metadataScore: 0, textScore: 0, totalScore: Number(row.rating),
    }));

    if (mapped.length < limit && (options.categoryIds?.length || options.brandIds?.length)) {
      const excludeNow = [...exclude, ...rows.map((r) => r.id)];
      const fallbackParams: unknown[] = [`{${excludeNow.join(",")}}`, limit - mapped.length];
      const fallback = await pool.query<{
        id: string; name: string; slug: string; rating: number;
        categoryName: string; brandName: string;
        price: number; percentDiscount: number;
      }>(
        `SELECT p.product_id AS "id", p.name, p.slug, p.rating,
                cat.name AS "categoryName", br.name AS "brandName",
                v.price, v.percent_discount AS "percentDiscount"
         FROM product p
         JOIN category cat ON p.category_id = cat.category_id
         JOIN brand br ON p.brand_id = br.brand_id
         LEFT JOIN LATERAL (
           SELECT price, percent_discount FROM variant
           WHERE product_id = p.product_id AND deleted_at IS NULL AND is_active = true LIMIT 1
         ) v ON true
         WHERE p.deleted_at IS NULL AND p.is_active = true
           AND NOT (p.product_id = ANY($1::text[]))
         ORDER BY p.rating DESC, p.created_at DESC
         LIMIT $2`,
        fallbackParams,
      ).then((r) => r.rows.map((row) => ({
        id: row.id, name: row.name, slug: row.slug, rating: Number(row.rating),
        category: { name: row.categoryName },
        brand: { name: row.brandName },
        variants: row.price != null ? [{ price: Number(row.price), percentDiscount: row.percentDiscount }] : [],
        metadataScore: 0, textScore: 0, totalScore: Number(row.rating),
      })));
      return [...mapped, ...fallback].slice(0, limit);
    }

    return mapped.slice(0, limit);
  },

  async findProductsByIds(ids: string[]) {
    if (!ids.length) return [];
    return pool.query<{
      id: string; name: string; slug: string; rating: number;
      categoryName: string; brandName: string;
      price: number; percentDiscount: number;
    }>(
      `SELECT p.product_id AS "id", p.name, p.slug, p.rating,
              cat.name AS "categoryName", br.name AS "brandName",
              v.price, v.percent_discount AS "percentDiscount"
       FROM product p
       JOIN category cat ON p.category_id = cat.category_id
       JOIN brand br ON p.brand_id = br.brand_id
       LEFT JOIN LATERAL (
         SELECT price, percent_discount FROM variant
         WHERE product_id = p.product_id AND deleted_at IS NULL AND is_active = true LIMIT 1
       ) v ON true
       WHERE p.product_id = ANY($1) AND p.deleted_at IS NULL AND p.is_active = true`,
      [ids],
    ).then((r) => r.rows.map((row) => ({
      id: row.id, name: row.name, slug: row.slug, rating: Number(row.rating),
      category: { name: row.categoryName },
      brand: { name: row.brandName },
      variants: row.price != null ? [{ price: Number(row.price), percentDiscount: row.percentDiscount }] : [],
    })));
  },

  async findActiveProductMeta(productId: string) {
    return pool.query<{
      id: string; name: string; categoryId: string; brandId: string;
      categoryName: string; brandName: string;
    }>(
      `SELECT p.product_id AS "id", p.name, p.category_id AS "categoryId", p.brand_id AS "brandId",
              cat.name AS "categoryName", br.name AS "brandName"
       FROM product p
       JOIN category cat ON p.category_id = cat.category_id
       JOIN brand br ON p.brand_id = br.brand_id
       WHERE p.product_id = $1 AND p.deleted_at IS NULL AND p.is_active = true
       LIMIT 1`,
      [productId],
    ).then((r) => {
      const row = r.rows[0];
      if (!row) return null;
      return { ...row, category: { name: row.categoryName }, brand: { name: row.brandName } };
    });
  },

  async createChatSession(data: { userId?: string; guestId?: string }) {
    return pool.query<ChatSessionEntity>(
      `INSERT INTO chat_session (user_id, guest_id, updated_at)
       VALUES ($1, $2, NOW())
       RETURNING chat_session_id AS "id", user_id AS "userId", guest_id AS "guestId",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [data.userId ?? null, data.guestId ?? null],
    ).then((r) => r.rows[0]);
  },

  async findChatSessionById(id: string) {
    const session = await selectOne<ChatSessionEntity>("AiMapper", "findChatSessionById", { id });
    if (!session) return null;
    const messages = await selectList<ChatMessageEntity>("AiMapper", "getRecentMessages", { sessionId: id, limit: 30 });
    return { ...session, messages };
  },

  async findChatSessionForOwner(id: string, userId?: string, guestId?: string) {
    if (!userId && !guestId) return null;
    const statement = userId
      ? "findChatSessionForOwnerByUser"
      : "findChatSessionForOwnerByGuest";
    const session = await selectOne<ChatSessionEntity>("AiMapper", statement, {
      id, userId: userId ?? null, guestId: guestId ?? null,
    });
    if (!session) return null;
    const messages = await selectList<ChatMessageEntity>("AiMapper", "getRecentMessages", { sessionId: id, limit: 30 });
    return { ...session, messages };
  },

  touchChatSession(id: string) {
    return pool.query(
      `UPDATE chat_session SET updated_at = NOW() WHERE chat_session_id = $1`, [id],
    );
  },

  createChatMessage(data: { sessionId: string; role: ChatMessageRole; content: string; metadata?: unknown }) {
    return pool.query<ChatMessageEntity>(
      `INSERT INTO chat_message (chat_session_id, role, content, metadata)
       VALUES ($1, $2, $3, $4::jsonb)
       RETURNING chat_message_id AS "id", chat_session_id AS "sessionId", role, content,
                 metadata, created_at AS "createdAt"`,
      [data.sessionId, data.role, data.content, data.metadata ? JSON.stringify(data.metadata) : null],
    ).then((r) => r.rows[0]);
  },

  getRecentMessages(sessionId: string, limit = 20) {
    return pool.query<ChatMessageEntity>(
      `SELECT chat_message_id AS "id", chat_session_id AS "sessionId", role, content, metadata, created_at AS "createdAt"
       FROM chat_message WHERE chat_session_id = $1
       ORDER BY created_at DESC
       LIMIT $2`,
      [sessionId, limit],
    ).then((r) => r.rows);
  },

  findUserOrdersSummary(userId: string, limit = 5) {
    return pool.query<{
      id: string; status: string; paymentStatus: string; shippingStatus: string;
      code: string; totalAfterDiscountAndShipping: number; createdAt: Date;
      itemProductName: string | null; itemQuantity: number | null;
    }>(
      `SELECT o.order_id AS "id", o.status, o.payment_status AS "paymentStatus",
              o.shipping_status AS "shippingStatus", o.code,
              o.total_after_discount_and_shipping AS "totalAfterDiscountAndShipping",
              o.created_at AS "createdAt",
              oi.product_name AS "itemProductName", oi.quantity AS "itemQuantity"
       FROM "order" o
       LEFT JOIN LATERAL (
         SELECT product_name, quantity FROM order_item WHERE order_id = o.order_id LIMIT 2
       ) oi ON true
       WHERE o.user_id = $1
       ORDER BY o.created_at DESC
       LIMIT $2`,
      [userId, limit],
    ).then((r) => {
      const orderMap = new Map<string, { id: string; status: string; paymentStatus: string; shippingStatus: string; code: string; totalAfterDiscountAndShipping: number; createdAt: Date; items: { productName: string; quantity: number }[] }>();
      for (const row of r.rows) {
        if (!orderMap.has(row.id)) {
          orderMap.set(row.id, { id: row.id, status: row.status, paymentStatus: row.paymentStatus, shippingStatus: row.shippingStatus, code: row.code, totalAfterDiscountAndShipping: Number(row.totalAfterDiscountAndShipping), createdAt: row.createdAt, items: [] });
        }
        if (row.itemProductName) {
          orderMap.get(row.id)!.items.push({ productName: row.itemProductName, quantity: row.itemQuantity ?? 0 });
        }
      }
      return [...orderMap.values()];
    });
  },

  findUserOrderById(userId: string, orderId: string) {
    return pool.query<{
      id: string; status: string; paymentStatus: string; shippingStatus: string;
      code: string; totalAfterDiscountAndShipping: number; createdAt: Date;
    }>(
      `SELECT o.order_id AS "id", o.status, o.payment_status AS "paymentStatus",
              o.shipping_status AS "shippingStatus", o.code,
              o.total_after_discount_and_shipping AS "totalAfterDiscountAndShipping",
              o.created_at AS "createdAt"
       FROM "order" o
       WHERE o.order_id = $1 AND o.user_id = $2 LIMIT 1`,
      [orderId, userId],
    ).then(async (r) => {
      const order = r.rows[0];
      if (!order) return null;
      const items = await pool.query<{ productName: string; quantity: number; price: number }>(
        `SELECT product_name AS "productName", quantity, price FROM order_item WHERE order_id = $1`, [orderId]
      ).then((r2) => r2.rows);
      return { ...order, totalAfterDiscountAndShipping: Number(order.totalAfterDiscountAndShipping), items };
    });
  },
};
