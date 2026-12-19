import type { PoolClient } from "pg";
import { pool } from "../config/database";
import { selectOne, selectList, execute, withTransaction } from "../config/sql-mapper";
import type {
  UserEntity,
  AddressEntity,
  SessionEntity,
  WishlistEntity,
  ReviewEntity,
  ReviewLikeEntity,
  OrderItemEntity,
} from "../types/entities";

const NS = "UserMapper";

export const userRepository = {
  findAuthContext(id: string) {
    return selectOne<Pick<UserEntity, "id" | "email" | "role" | "isActive" | "isVerified">>(NS, "findAuthContext", { id });
  },

  findProfile(id: string) {
    return selectOne<Pick<UserEntity, "id" | "name" | "email" | "phone" | "role" | "isVerified" | "isActive" | "avatarUrl" | "notifyNewProducts" | "createdAt" | "updatedAt">>(NS, "findProfile", { id });
  },

  async updateProfile(id: string, data: Partial<UserEntity & { avatarPublicId?: string }>) {
    const setClauses: string[] = ["updated_at = NOW()"];
    const values: unknown[] = [];
    let idx = 1;
    const colMap: Record<string, string> = {
      name: "name", email: "email", phone: "phone",
      avatarUrl: "avatar_url", avatarPublicId: "avatar_public_id",
      notifyNewProducts: "notify_new_products",
    };
    for (const [key, val] of Object.entries(data)) {
      if (val === undefined) continue;
      const col = colMap[key];
      if (col) { setClauses.push(`${col} = $${idx++}`); values.push(val); }
    }
    values.push(id);
    return pool.query<Pick<UserEntity, "id" | "name" | "email" | "phone" | "avatarUrl" | "notifyNewProducts" | "updatedAt">>(
      `UPDATE "user" SET ${setClauses.join(", ")} WHERE user_id = $${idx}
       RETURNING user_id AS "id", name, email, phone, avatar_url AS "avatarUrl",
                 notify_new_products AS "notifyNewProducts", updated_at AS "updatedAt"`,
      values,
    ).then((r) => r.rows[0] ?? null);
  },

  listAddresses(userId: string) {
    return selectList<AddressEntity>(NS, "listAddresses", { userId });
  },

  clearDefaultAddresses(userId: string) {
    return execute(NS, "clearDefaultAddresses", { userId });
  },

  countAddresses(userId: string) {
    return selectOne<{ count: string }>(NS, "countAddresses", { userId }).then((r) => Number(r?.count ?? 0));
  },

  findAddressById(id: string, userId: string) {
    return selectOne<AddressEntity>(NS, "findAddressById", { id, userId });
  },

  async createAddress(data: Omit<AddressEntity, "id" | "createdAt" | "updatedAt">) {
    return pool.query<AddressEntity>(
      `INSERT INTO address (user_id, name, phone, province, district, ward, detail, is_default, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       RETURNING address_id AS "id", user_id AS "userId", name, phone, province, district, ward, detail,
                 is_default AS "isDefault", created_at AS "createdAt", updated_at AS "updatedAt"`,
      [data.userId, data.name, data.phone, data.province, data.district, data.ward, data.detail, data.isDefault ?? false],
    ).then((r) => r.rows[0]);
  },

  async updateAddress(id: string, data: Partial<AddressEntity>) {
    const setClauses: string[] = ["updated_at = NOW()"];
    const values: unknown[] = [];
    let idx = 1;
    const colMap: Record<string, string> = {
      name: "name", phone: "phone", province: "province", district: "district",
      ward: "ward", detail: "detail", isDefault: "is_default",
    };
    for (const [key, val] of Object.entries(data)) {
      if (val === undefined) continue;
      const col = colMap[key];
      if (col) { setClauses.push(`${col} = $${idx++}`); values.push(val); }
    }
    values.push(id);
    return pool.query<AddressEntity>(
      `UPDATE address SET ${setClauses.join(", ")} WHERE address_id = $${idx}
       RETURNING address_id AS "id", user_id AS "userId", name, phone, province, district, ward, detail,
                 is_default AS "isDefault", created_at AS "createdAt", updated_at AS "updatedAt"`,
      values,
    ).then((r) => r.rows[0] ?? null);
  },

  deleteAddress(id: string) {
    return execute(NS, "deleteAddress", { id });
  },

  findLatestAddress(userId: string) {
    return selectOne<AddressEntity>(NS, "findLatestAddress", { userId });
  },

  async listWishlist(userId: string) {
    const rows = await pool
      .query<WishlistEntity & { productId: string; variantId: string | null }>(
        `SELECT wishlist_id AS "id", user_id AS "userId", product_id AS "productId",
                variant_id AS "variantId", added_at AS "addedAt"
         FROM wishlist
         WHERE user_id = $1
         ORDER BY added_at DESC`,
        [userId],
      )
      .then((r) => r.rows);
    if (!rows.length) return rows;

    const productIds = [...new Set(rows.map((r) => r.productId))];
    const variantIds = [...new Set(rows.filter((r) => r.variantId).map((r) => r.variantId!))] ;

    const [products, productImages, variants, variantImages, colors] = await Promise.all([
      pool.query(
        `SELECT product_id AS "id", name, slug, rating, num_reviews AS "numReviews"
         FROM product WHERE product_id = ANY($1) AND deleted_at IS NULL`, [productIds]
      ).then((r) => r.rows),
      pool.query(
        `SELECT product_id AS "productId", url, is_main AS "isMain"
         FROM product_image WHERE product_id = ANY($1) AND is_main = true LIMIT ${productIds.length}`, [productIds]
      ).then((r) => r.rows),
      variantIds.length ? pool.query(
        `SELECT variant_id AS "id", price, percent_discount AS "percentDiscount", color_id AS "colorId"
         FROM variant WHERE variant_id = ANY($1) AND deleted_at IS NULL AND is_active = true`, [variantIds]
      ).then((r) => r.rows) : [],
      variantIds.length ? pool.query(
        `SELECT variant_id AS "variantId", url, is_main AS "isMain"
         FROM variant_image WHERE variant_id = ANY($1) AND is_main = true LIMIT ${variantIds.length}`, [variantIds]
      ).then((r) => r.rows) : [],
      pool.query(
        `SELECT c.color_id AS "id", c.name, c.code, c.colors, c.type, v.variant_id AS "variantId"
         FROM color c JOIN variant v ON v.color_id = c.color_id
         WHERE v.product_id = ANY($1) AND v.deleted_at IS NULL AND v.is_active = true`, [productIds]
      ).then((r) => r.rows),
    ]);

    const productMap = new Map(products.map((p: { id: string }) => [p.id, p]));
    const productImageMap = new Map(productImages.map((img: { productId: string }) => [img.productId, img]));
    const variantMap = new Map(variants.map((v: { id: string }) => [v.id, v]));
    const variantImageMap = new Map(variantImages.map((img: { variantId: string }) => [img.variantId, img]));
    const colorByVariant = new Map(colors.map((c: { variantId: string }) => [c.variantId, c]));
    const colorsByProduct = new Map<string, typeof colors>();
    for (const c of colors) {
      if (!colorsByProduct.has(c.variantId)) colorsByProduct.set(c.variantId, []);
    }
    const productVariants = new Map<string, typeof variants>();
    for (const v of variants) {
      if (!productVariants.has(v.variantId)) productVariants.set(v.variantId, v);
    }

    return rows.map((r) => {
      const product = productMap.get(r.productId) ?? null;
      const variant = r.variantId ? (variantMap.get(r.variantId) ?? null) : null;
      const colorList = product ? colors.filter((c: { variantId: string; id: string }) => variants.some((v: { id: string; colorId: string }) => v.colorId === c.id)).slice(0, 5) : [];
      return {
        ...r,
        product: product ? {
          ...product,
          images: productImageMap.has(r.productId) ? [productImageMap.get(r.productId)] : [],
          variants: colorList.map((c: { variantId: string; id: string }) => {
            const v = variantMap.get(c.variantId) ?? variants.find((vv: { colorId: string }) => vv.colorId === c.id);
            return v ? { ...v, color: c } : null;
          }).filter(Boolean),
        } : null,
        variant: variant ? {
          ...variant,
          color: colorByVariant.get(r.variantId!) ?? null,
          images: variantImageMap.has(r.variantId!) ? [variantImageMap.get(r.variantId!)] : [],
        } : null,
      };
    });
  },

  findActiveProduct(id: string) {
    return selectOne<Pick<UserEntity, "id"> & { deletedAt: Date | null }>(NS, "findActiveProduct", { id });
  },

  findWishlistByUserProduct(userId: string, productId: string) {
    return selectOne<WishlistEntity>(NS, "findWishlistByUserProduct", { userId, productId });
  },

  createWishlistItem(data: { userId: string; productId: string; variantId?: string | null }) {
    return pool.query<WishlistEntity>(
      `INSERT INTO wishlist (user_id, product_id, variant_id)
       VALUES ($1, $2, $3)
       RETURNING wishlist_id AS "id", user_id AS "userId", product_id AS "productId",
                 variant_id AS "variantId", added_at AS "addedAt"`,
      [data.userId, data.productId, data.variantId ?? null],
    ).then((r) => r.rows[0]);
  },

  findWishlistItem(id: string, userId: string) {
    return selectOne<WishlistEntity>(NS, "findWishlistItem", { id, userId });
  },

  deleteWishlistItem(id: string) {
    return execute(NS, "deleteWishlistItem", { id });
  },

  async recordProductView(userId: string, productId: string) {
    return withTransaction(async (client) => {
      const inserted = await client.query<{
        id: string;
        userId: string;
        productId: string;
        viewedAt: Date;
      }>(
        `INSERT INTO product_view (user_id, product_id, viewed_at)
         VALUES ($1, $2, CURRENT_TIMESTAMP)
         ON CONFLICT (user_id, product_id)
         DO UPDATE SET viewed_at = CURRENT_TIMESTAMP
         RETURNING product_view_id AS "id", user_id AS "userId",
                   product_id AS "productId", viewed_at AS "viewedAt"`,
        [userId, productId],
      );

      await client.query(
        `DELETE FROM product_view
         WHERE user_id = $1
           AND viewed_at < NOW() - INTERVAL '30 days'`,
        [userId],
      );

      await client.query(
        `DELETE FROM product_view
         WHERE user_id = $1
           AND product_view_id IN (
             SELECT product_view_id
             FROM product_view
             WHERE user_id = $1
             ORDER BY viewed_at DESC
             OFFSET 50
           )`,
        [userId],
      );

      return inserted.rows[0];
    });
  },

  async listRecentlyViewed(userId: string, range: "all" | "today" | "week") {
    const rangeSql =
      range === "today"
        ? `AND pv.viewed_at >= (date_trunc('day', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh')`
        : range === "week"
          ? `AND pv.viewed_at >= (date_trunc('week', now() AT TIME ZONE 'Asia/Ho_Chi_Minh') AT TIME ZONE 'Asia/Ho_Chi_Minh')`
          : "";

    const rows = await pool
      .query<{
        id: string;
        viewedAt: Date;
        productId: string;
        name: string;
        slug: string;
        rating: number;
        numReviews: number;
        imageUrl: string | null;
        minPrice: string | null;
        maxPrice: string | null;
        maxListPrice: string | null;
        maxDiscountPercent: number | null;
      }>(
        `SELECT
           pv.product_view_id AS "id",
           pv.viewed_at AS "viewedAt",
           p.product_id AS "productId",
           p.name,
           p.slug,
           p.rating,
           p.num_reviews AS "numReviews",
           img.url AS "imageUrl",
           prices.min_price AS "minPrice",
           prices.max_price AS "maxPrice",
           prices.max_list_price AS "maxListPrice",
           prices.max_discount AS "maxDiscountPercent"
         FROM product_view pv
         JOIN product p
           ON p.product_id = pv.product_id
          AND p.deleted_at IS NULL
          AND p.is_active = true
          AND EXISTS (
            SELECT 1 FROM variant v
            WHERE v.product_id = p.product_id
              AND v.deleted_at IS NULL
              AND v.is_active = true
          )
         LEFT JOIN LATERAL (
           SELECT url
           FROM product_image
           WHERE product_id = p.product_id
           ORDER BY is_main DESC, display_order ASC
           LIMIT 1
         ) img ON true
         LEFT JOIN LATERAL (
           SELECT
             MIN(ROUND(price * (1 - LEAST(GREATEST(percent_discount, 0), 100) / 100.0))) AS min_price,
             MAX(ROUND(price * (1 - LEAST(GREATEST(percent_discount, 0), 100) / 100.0))) AS max_price,
             MAX(price) AS max_list_price,
             MAX(LEAST(GREATEST(percent_discount, 0), 100)) AS max_discount
           FROM variant
           WHERE product_id = p.product_id
             AND deleted_at IS NULL
             AND is_active = true
         ) prices ON true
         WHERE pv.user_id = $1
           AND pv.viewed_at >= NOW() - INTERVAL '30 days'
           ${rangeSql}
         ORDER BY pv.viewed_at DESC
         LIMIT 50`,
        [userId],
      )
      .then((result) => result.rows);

    return rows.map((row) => {
      const min = row.minPrice == null ? null : Number(row.minPrice);
      const max = row.maxPrice == null ? null : Number(row.maxPrice);
      const discount = row.maxDiscountPercent ?? 0;
      const single = min != null && max != null && min === max;
      return {
        id: row.id,
        viewedAt: row.viewedAt,
        product: {
          id: row.productId,
          name: row.name,
          slug: row.slug,
          rating: row.rating,
          numReviews: row.numReviews,
          images: row.imageUrl ? [{ url: row.imageUrl }] : [],
          price: min,
          originalPrice:
            single && discount > 0 && row.maxListPrice != null
              ? Number(row.maxListPrice)
              : null,
          priceRange: {
            min,
            max,
            isSinglePrice: single,
          },
          hasDiscount: discount > 0,
          discountPercent: discount,
          salePercentage: discount,
        },
      };
    });
  },

  async deleteRecentlyViewed(userId: string, productId: string) {
    const result = await pool.query(
      `DELETE FROM product_view
       WHERE user_id = $1 AND product_id = $2`,
      [userId, productId],
    );
    return result.rowCount ?? 0;
  },

  async listMyReviews(
    where: { userId: string; deletedAt?: null; isActive?: boolean },
    skip: number,
    limit: number,
  ) {
    const [rows, cnt] = await Promise.all([
      pool.query<ReviewEntity & Record<string, unknown>>(
        `SELECT r.review_id AS "id", r.user_id AS "userId", r.product_id AS "productId",
                r.order_item_id AS "orderItemId", r.rating, r.content,
                r.number_of_likes AS "numberOfLikes", r.is_active AS "isActive",
                r.deleted_at AS "deletedAt", r.created_at AS "createdAt", r.updated_at AS "updatedAt",
                u.name AS "userName", u.avatar_url AS "userAvatarUrl",
                p.product_id AS "pId", p.name AS "productName", p.slug AS "productSlug",
                pi.url AS "productImageUrl",
                oi.order_item_id AS "oiId", oi.product_name AS "oiProductName", oi.image AS "oiImage"
         FROM review r
         JOIN "user" u ON r.user_id = u.user_id
         JOIN product p ON r.product_id = p.product_id
         LEFT JOIN product_image pi ON p.product_id = pi.product_id AND pi.is_main = true
         LEFT JOIN order_item oi ON r.order_item_id = oi.order_item_id
         WHERE r.user_id = $1
           AND r.deleted_at IS NULL
           ${where.isActive !== undefined ? `AND r.is_active = ${where.isActive}` : ""}
         ORDER BY r.created_at DESC
         LIMIT $2 OFFSET $3`,
        [where.userId, limit, skip],
      ).then((r) => r.rows.map((row) => ({
        id: row.id, userId: row.userId, productId: row.productId,
        orderItemId: row.orderItemId, rating: row.rating, content: row.content,
        numberOfLikes: row.numberOfLikes, isActive: row.isActive, deletedAt: row.deletedAt,
        createdAt: row.createdAt, updatedAt: row.updatedAt,
        user: { id: row.userId, name: row.userName, avatarUrl: row.userAvatarUrl },
        product: { id: row.pId, name: row.productName, slug: row.productSlug, images: row.productImageUrl ? [{ url: row.productImageUrl }] : [] },
        orderItem: row.oiId ? { id: row.oiId, productName: row.oiProductName, image: row.oiImage } : null,
      }))),
      pool.query<{ count: string }>(
        `SELECT COUNT(*) AS count FROM review WHERE user_id = $1 AND deleted_at IS NULL`,
        [where.userId],
      ).then((r) => Number(r.rows[0]?.count ?? 0)),
    ]);
    return [rows, cnt] as [typeof rows, number];
  },

  findCompletedOrderItem(orderItemId: string, userId: string) {
    return pool.query<OrderItemEntity & { variantProductId: string }>(
      `SELECT oi.order_item_id AS "id", oi.order_id AS "orderId", oi.variant_id AS "variantId",
              oi.size_id AS "sizeId", oi.product_name AS "productName", oi.quantity, oi.price, oi.image,
              v.product_id AS "variantProductId"
       FROM order_item oi
       JOIN "order" o ON oi.order_id = o.order_id
       JOIN variant v ON oi.variant_id = v.variant_id
       WHERE oi.order_item_id = $1 AND o.user_id = $2 AND o.status IN ('delivered', 'completed')
       LIMIT 1`,
      [orderItemId, userId],
    ).then((r) => {
      const row = r.rows[0];
      if (!row) return null;
      return { ...row, variant: { productId: row.variantProductId } };
    });
  },

  findReviewByOrderItemId(orderItemId: string) {
    return selectOne<ReviewEntity>(NS, "findReviewByOrderItemId", { orderItemId });
  },

  findUserReview(id: string, userId: string) {
    return selectOne<ReviewEntity>(NS, "findUserReview", { id, userId });
  },

  findActiveReview(id: string) {
    return selectOne<ReviewEntity>(NS, "findActiveReview", { id });
  },

  findReviewLike(reviewId: string, userId: string) {
    return selectOne<ReviewLikeEntity>(NS, "findReviewLike", { reviewId, userId });
  },

  async listReviewableOrderItems(userId: string) {
    return pool.query<Record<string, unknown>>(
      `SELECT oi.order_item_id AS "id", oi.order_id AS "orderId", oi.variant_id AS "variantId",
              oi.size_id AS "sizeId", oi.product_name AS "productName", oi.quantity, oi.price, oi.image,
              o.order_id AS "oId", o.code AS "oCode", o.delivered_at AS "oDeliveredAt",
              v.product_id AS "vProductId", v.color_id AS "vColorId",
              c.color_id AS "cId", c.name AS "cName", c.code AS "cCode",
              p.product_id AS "pId", p.name AS "pName", p.slug AS "pSlug",
              pi.url AS "piUrl",
              s.size_id AS "sId", s.value AS "sValue", s.description AS "sDesc"
       FROM order_item oi
       JOIN "order" o ON oi.order_id = o.order_id
       JOIN variant v ON oi.variant_id = v.variant_id
       JOIN color c ON v.color_id = c.color_id
       JOIN product p ON v.product_id = p.product_id
       LEFT JOIN product_image pi ON p.product_id = pi.product_id AND pi.is_main = true
       JOIN size s ON oi.size_id = s.size_id
       WHERE o.user_id = $1
         AND o.status IN ('delivered', 'completed')
         AND o.payment_status = 'paid'
         AND o.delivered_at IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM review r WHERE r.order_item_id = oi.order_item_id AND r.deleted_at IS NULL)
       ORDER BY o.delivered_at DESC`,
      [userId],
    ).then((r) => r.rows.map((row) => ({
      id: row.id, orderId: row.orderId, variantId: row.variantId, sizeId: row.sizeId,
      productName: row.productName, quantity: row.quantity, price: row.price, image: row.image,
      order: { id: row.oId, code: row.oCode, deliveredAt: row.oDeliveredAt },
      variant: {
        id: row.variantId,
        color: { id: row.cId, name: row.cName, code: row.cCode },
        product: { id: row.pId, name: row.pName, slug: row.pSlug, images: row.piUrl ? [{ url: row.piUrl }] : [] },
      },
      size: { id: row.sId, value: row.sValue, description: row.sDesc },
    })));
  },

  runTransaction<T>(fn: (tx: PoolClient) => Promise<T>) {
    return withTransaction(fn);
  },

  async createReviewWithProductStats(tx: PoolClient, data: Partial<ReviewEntity>, productId: string) {
    const res = await tx.query<ReviewEntity>(
      `INSERT INTO review (user_id, product_id, order_item_id, rating, content, is_active, updated_at)
       VALUES ($1, $2, $3, $4, $5, true, NOW())
       RETURNING review_id AS "id", user_id AS "userId", product_id AS "productId",
                 order_item_id AS "orderItemId", rating, content,
                 number_of_likes AS "numberOfLikes", is_active AS "isActive",
                 deleted_at AS "deletedAt", created_at AS "createdAt", updated_at AS "updatedAt"`,
      [data.userId, data.productId, data.orderItemId, data.rating, data.content],
    );
    const newReview = res.rows[0];
    const stats = await tx.query<{ avg: string; count: string }>(
      `SELECT AVG(rating)::float8 AS avg, COUNT(*) AS count FROM review WHERE product_id = $1 AND deleted_at IS NULL AND is_active = true`,
      [productId],
    ).then((r) => r.rows[0]);
    await tx.query(
      `UPDATE product SET rating = $1, num_reviews = $2, updated_at = NOW() WHERE product_id = $3`,
      [parseFloat(stats?.avg ?? "0"), Number(stats?.count ?? 0), productId],
    );
    return newReview;
  },

  async updateReviewWithProductStats(
    tx: PoolClient,
    id: string,
    data: { rating?: number; content?: string; isActive?: boolean; deletedAt?: Date | null; deletedById?: string | null },
    productId: string,
    recalcRating: boolean,
  ) {
    const setClauses: string[] = ["updated_at = NOW()"];
    const values: unknown[] = [];
    let idx = 1;
    if (data.rating !== undefined) { setClauses.push(`rating = $${idx++}`); values.push(data.rating); }
    if (data.content !== undefined) { setClauses.push(`content = $${idx++}`); values.push(data.content); }
    if (data.isActive !== undefined) { setClauses.push(`is_active = $${idx++}`); values.push(data.isActive); }
    if (data.deletedAt !== undefined) { setClauses.push(`deleted_at = $${idx++}`); values.push(data.deletedAt); }
    if (data.deletedById !== undefined) { setClauses.push(`deleted_by_id = $${idx++}`); values.push(data.deletedById); }
    values.push(id);
    const updated = await tx.query<ReviewEntity>(
      `UPDATE review SET ${setClauses.join(", ")} WHERE review_id = $${idx}
       RETURNING review_id AS "id", user_id AS "userId", product_id AS "productId",
                 order_item_id AS "orderItemId", rating, content,
                 number_of_likes AS "numberOfLikes", is_active AS "isActive",
                 deleted_at AS "deletedAt", created_at AS "createdAt", updated_at AS "updatedAt"`,
      values,
    ).then((r) => r.rows[0]);

    if (recalcRating) {
      const stats = await tx.query<{ avg: string; count: string }>(
        `SELECT AVG(rating)::float8 AS avg, COUNT(*) AS count FROM review WHERE product_id = $1 AND deleted_at IS NULL AND is_active = true`,
        [productId],
      ).then((r) => r.rows[0]);
      await tx.query(
        `UPDATE product SET rating = $1, num_reviews = $2, updated_at = NOW() WHERE product_id = $3`,
        [parseFloat(stats?.avg ?? "0"), Number(stats?.count ?? 0), productId],
      );
    }
    return updated;
  },

  async softDeleteReviewWithProductStats(tx: PoolClient, id: string, productId: string, deletedById: string) {
    await tx.query(
      `UPDATE review SET deleted_at = NOW(), deleted_by_id = $1, updated_at = NOW() WHERE review_id = $2`,
      [deletedById, id],
    );
    const stats = await tx.query<{ avg: string; count: string }>(
      `SELECT AVG(rating)::float8 AS avg, COUNT(*) AS count FROM review WHERE product_id = $1 AND deleted_at IS NULL AND is_active = true`,
      [productId],
    ).then((r) => r.rows[0]);
    await tx.query(
      `UPDATE product SET rating = $1, num_reviews = $2, updated_at = NOW() WHERE product_id = $3`,
      [parseFloat(stats?.avg ?? "0"), Number(stats?.count ?? 0), productId],
    );
  },

  removeReviewLike(reviewId: string, userId: string) {
    return withTransaction(async (tx: PoolClient) => {
      await tx.query(`DELETE FROM review_like WHERE review_id = $1 AND user_id = $2`, [reviewId, userId]);
      await tx.query(`UPDATE review SET number_of_likes = number_of_likes - 1 WHERE review_id = $1`, [reviewId]);
    });
  },

  addReviewLike(reviewId: string, userId: string) {
    return withTransaction(async (tx: PoolClient) => {
      await tx.query(`INSERT INTO review_like (review_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [reviewId, userId]);
      await tx.query(`UPDATE review SET number_of_likes = number_of_likes + 1 WHERE review_id = $1`, [reviewId]);
    });
  },

  listAdminUsers() {
    return selectList<Pick<UserEntity, "id" | "userCode" | "name" | "email" | "phone" | "role" | "isActive" | "isVerified" | "blockedAt" | "avatarUrl">>(NS, "listAdminUsers", {});
  },

  listActiveShippers() {
    return selectList<Pick<UserEntity, "id" | "name" | "email" | "phone" | "role" | "isActive" | "avatarUrl">>(NS, "listActiveShippers", {});
  },

  findAdminUser(id: string) {
    return selectOne<Pick<UserEntity, "id" | "userCode" | "name" | "email" | "phone" | "role" | "isActive" | "isVerified" | "blockedAt" | "avatarUrl">>(NS, "findAdminUser", { id });
  },

  findUserRole(id: string) {
    return selectOne<Pick<UserEntity, "id" | "role">>(NS, "findUserRole", { id });
  },

  countAdmins() {
    return selectOne<{ count: number }>(NS, "countAdmins", {});
  },

  updateUserRole(userId: string, role: string) {
    return execute(NS, "updateUserRole", { userId, role });
  },

  listActiveSessions() {
    return selectList<Pick<SessionEntity, "id" | "userId" | "userAgent" | "ip" | "browserName" | "createdAt">>(NS, "listActiveSessions", {});
  },

  blockUser(userId: string, isBlock: boolean) {
    return withTransaction(async (tx: PoolClient) => {
      await tx.query(
        `UPDATE "user" SET is_active = $1, blocked_at = $2, updated_at = NOW() WHERE user_id = $3`,
        [!isBlock, isBlock ? new Date() : null, userId],
      );
      if (isBlock) {
        await tx.query(`UPDATE session SET is_active = false WHERE user_id = $1`, [userId]);
      }
    });
  },

  logoutUserSessions(userId: string) {
    return execute(NS, "logoutUserSessions", { userId });
  },
};
