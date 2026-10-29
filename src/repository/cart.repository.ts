import type { PoolClient } from "pg";
import { pool } from "../config/database";
import { selectOne, selectList, execute, withTransaction } from "../config/sql-mapper";
import type { CartEntity, CartItemEntity, VariantEntity, VariantSizeEntity } from "../types/entities";

const NS = "CartMapper";

export type CartItemWithRelations = CartItemEntity & {
  variant?: {
    id: string;
    colorId: string;
    productId: string;
    price: number;
    percentDiscount: number;
    color?: { id: string; name: string; code: string | null; colors: string[] | null; type: string } | null;
    product?: { id: string; name: string; slug: string } | null;
    images?: { url: string; isMain: boolean }[];
  } | null;
  size?: { id: string; value: number; type: string; description: string | null } | null;
};

export type CartWithItems = CartEntity & { items: CartItemWithRelations[] };

async function enrichCartItems(items: CartItemEntity[]): Promise<CartItemWithRelations[]> {
  if (!items.length) return [];
  const variantIds = [...new Set(items.map((i) => i.variantId))];
  const sizeIds = [...new Set(items.map((i) => i.sizeId))];

  const [variants, colors, products, variantImages, sizes] = await Promise.all([
    pool.query<VariantEntity & { colorId: string; productId: string }>(
      `SELECT variant_id AS "id", color_id AS "colorId", product_id AS "productId",
              price, percent_discount AS "percentDiscount"
       FROM variant WHERE variant_id = ANY($1)`, [variantIds]
    ).then((r) => r.rows),
    pool.query(
      `SELECT v.variant_id AS "variantId", c.color_id AS "id", c.name, c.code, c.colors, c.type
       FROM variant v JOIN color c ON v.color_id = c.color_id WHERE v.variant_id = ANY($1)`, [variantIds]
    ).then((r) => r.rows),
    pool.query(
      `SELECT v.variant_id AS "variantId", p.product_id AS "id", p.name, p.slug
       FROM variant v JOIN product p ON v.product_id = p.product_id WHERE v.variant_id = ANY($1)`, [variantIds]
    ).then((r) => r.rows),
    pool.query(
      `SELECT variant_id AS "variantId", url, is_main AS "isMain"
       FROM variant_image WHERE variant_id = ANY($1) AND is_main = true`, [variantIds]
    ).then((r) => r.rows),
    pool.query(
      `SELECT size_id AS "id", value, type, description FROM size WHERE size_id = ANY($1)`, [sizeIds]
    ).then((r) => r.rows),
  ]);

  const variantMap = new Map(variants.map((v) => [v.id, v]));
  const colorByVariant = new Map(colors.map((c) => [c.variantId, c]));
  const productByVariant = new Map(products.map((p) => [p.variantId, p]));
  const imageByVariant = new Map(variantImages.map((img) => [img.variantId, img]));
  const sizeMap = new Map(sizes.map((s) => [s.id, s]));

  return items.map((item) => {
    const v = variantMap.get(item.variantId);
    return {
      ...item,
      variant: v ? {
        id: v.id,
        colorId: v.colorId,
        productId: v.productId,
        price: Number(v.price),
        percentDiscount: v.percentDiscount,
        color: colorByVariant.get(v.id) ?? null,
        product: productByVariant.get(v.id) ?? null,
        images: imageByVariant.has(v.id) ? [imageByVariant.get(v.id)!] : [],
      } : null,
      size: sizeMap.get(item.sizeId) ?? null,
    };
  });
}

export const cartRepository = {
  runTransaction<T>(fn: (tx: PoolClient) => Promise<T>) {
    return withTransaction(fn);
  },

  findByUserId(userId: string) {
    return selectOne<CartEntity>(NS, "findByUserId", { userId });
  },

  createForUser(userId: string) {
    return selectOne<CartEntity>(NS, "createForUser", { userId });
  },

  async findPopulatedById(cartId: string) {
    const cart = await pool.query<CartEntity>(
      `SELECT cart_id AS "id", user_id AS "userId", created_at AS "createdAt", updated_at AS "updatedAt"
       FROM cart WHERE cart_id = $1`, [cartId]
    ).then((r) => r.rows[0] ?? null);
    if (!cart) return null;
    const rawItems = await selectList<CartItemEntity>(NS, "listCartItems", { cartId });
    const items = await enrichCartItems(rawItems);
    return { ...cart, items } as CartWithItems;
  },

  async findActiveVariant(tx: PoolClient, variantId: string) {
    const res = await tx.query<VariantEntity & { colorId: string; productId: string }>(
      `SELECT variant_id AS "id", color_id AS "colorId", product_id AS "productId",
              price, percent_discount AS "percentDiscount", is_active AS "isActive", deleted_at AS "deletedAt"
       FROM variant WHERE variant_id = $1 AND is_active = true AND deleted_at IS NULL LIMIT 1`,
      [variantId],
    );
    const v = res.rows[0];
    if (!v) return null;

    const [product, images] = await Promise.all([
      tx
        .query<{ id: string; name: string }>(
          `SELECT product_id AS "id", name FROM product WHERE product_id = $1 LIMIT 1`,
          [v.productId],
        )
        .then(async (r) => {
          const p = r.rows[0];
          if (!p) return null;
          const img = await tx.query<{ url: string }>(
            `SELECT url FROM product_image WHERE product_id = $1 AND is_main = true LIMIT 1`,
            [v.productId],
          );
          return { id: p.id, name: p.name, images: img.rows };
        }),
      tx
        .query<{ url: string; isMain: boolean }>(
          `SELECT url, is_main AS "isMain" FROM variant_image WHERE variant_id = $1 AND is_main = true LIMIT 1`,
          [v.id],
        )
        .then((r) => r.rows),
    ]);

    return { ...v, product, images };
  },

  findVariantSize(tx: PoolClient, variantId: string, sizeId: string) {
    return tx.query<VariantSizeEntity>(
      `SELECT variant_size_id AS "id", variant_id AS "variantId", size_id AS "sizeId",
              quantity, sku, is_size_available AS "isSizeAvailable"
       FROM variant_size WHERE variant_id = $1 AND size_id = $2 LIMIT 1`,
      [variantId, sizeId],
    ).then((r) => r.rows[0] ?? null);
  },

  findCartItem(tx: PoolClient, cartId: string, variantId: string, sizeId: string) {
    return tx.query<CartItemEntity>(
      `SELECT cart_item_id AS "id", cart_id AS "cartId", variant_id AS "variantId",
              size_id AS "sizeId", quantity, price, product_name AS "productName", image,
              is_selected AS "isSelected", is_available AS "isAvailable",
              unavailable_reason AS "unavailableReason"
       FROM cart_item WHERE cart_id = $1 AND variant_id = $2 AND size_id = $3 LIMIT 1`,
      [cartId, variantId, sizeId],
    ).then((r) => r.rows[0] ?? null);
  },

  upsertCartItem(
    tx: PoolClient,
    params: {
      existingId?: string;
      cartId: string;
      variantId: string;
      sizeId: string;
      quantity: number;
      price: number;
      productName: string;
      image: string;
    },
  ) {
    if (params.existingId) {
      return tx.query(
        `UPDATE cart_item SET quantity = $1, price = $2 WHERE cart_item_id = $3
         RETURNING cart_item_id AS "id"`,
        [params.quantity, params.price, params.existingId],
      ).then((r) => r.rows[0] ?? null);
    }
    return tx.query(
      `INSERT INTO cart_item (cart_id, variant_id, size_id, quantity, price, product_name, image)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING cart_item_id AS "id"`,
      [params.cartId, params.variantId, params.sizeId, params.quantity, params.price, params.productName, params.image],
    ).then((r) => r.rows[0] ?? null);
  },

  findCartItemById(cartId: string, itemId: string) {
    return selectOne<CartItemEntity>(NS, "findCartItemById", { cartId, itemId });
  },

  updateCartItemQuantity(itemId: string, quantity: number) {
    return execute(NS, "updateCartItemQuantity", { itemId, quantity });
  },

  deleteCartItem(itemId: string) {
    return execute(NS, "deleteCartItem", { itemId });
  },

  deleteAllItems(cartId: string) {
    return execute(NS, "deleteAllItems", { cartId });
  },

  updateCartItemSelection(itemId: string, isSelected: boolean) {
    return execute(NS, "updateCartItemSelection", { itemId, isSelected });
  },

  updateAllItemsSelection(cartId: string, isSelected: boolean) {
    return execute(NS, "updateAllItemsSelection", { cartId, isSelected });
  },

  async findCartWithSelectedItems(userId: string) {
    const cart = await selectOne<CartEntity>(NS, "findByUserId", { userId });
    if (!cart) return null;
    const rawItems = await selectList<CartItemEntity>(NS, "listSelectedCartItems", { cartId: cart.id });
    const variantIds = [...new Set(rawItems.map((i) => i.variantId))];
    const sizeIds = [...new Set(rawItems.map((i) => i.sizeId))];

    const [variants, sizes] = await Promise.all([
      variantIds.length
        ? pool.query(`SELECT variant_id AS "id", price, percent_discount AS "percentDiscount" FROM variant WHERE variant_id = ANY($1)`, [variantIds]).then((r) => r.rows)
        : [],
      sizeIds.length
        ? pool.query(`SELECT size_id AS "id", value, type, description FROM size WHERE size_id = ANY($1)`, [sizeIds]).then((r) => r.rows)
        : [],
    ]);

    const variantMap = new Map(variants.map((v: { id: string }) => [v.id, v]));
    const sizeMap = new Map(sizes.map((s: { id: string }) => [s.id, s]));

    const items = rawItems.map((item) => ({
      ...item,
      variant: variantMap.get(item.variantId) ?? null,
      size: sizeMap.get(item.sizeId) ?? null,
    }));

    return { ...cart, items };
  },
};
