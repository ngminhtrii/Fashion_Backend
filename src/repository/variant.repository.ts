import type { PoolClient } from "pg";
import { pool } from "../config/database";
import { selectOne, selectList, execute, withTransaction } from "../config/sql-mapper";
import type {
  VariantEntity,
  VariantImageEntity,
  VariantSizeEntity,
  SizeEntity,
  ColorEntity,
  ProductEntity,
} from "../types/entities";

const NS = "VariantMapper";

export type VariantWithRelations = VariantEntity & {
  color: ColorEntity | null;
  product?: Pick<ProductEntity, "id" | "name" | "slug"> | null;
  images: VariantImageEntity[];
  sizes: (VariantSizeEntity & { size: SizeEntity })[];
  priceFinal: number;
  profit: number;
};

async function fetchVariantFull(id: string): Promise<VariantWithRelations | null> {
  const variant = await selectOne<VariantEntity>(NS, "findActiveById", { id });
  if (!variant) return null;
  return enrichVariant(variant);
}

async function enrichVariant(v: VariantEntity): Promise<VariantWithRelations> {
  const [color, product, images, sizes] = await Promise.all([
    pool.query<ColorEntity>(`SELECT color_id AS "id", name, code, colors, type FROM color WHERE color_id = $1`, [(v as unknown as { colorId: string }).colorId]).then((r) => r.rows[0] ?? null),
    pool.query<Pick<ProductEntity, "id" | "name" | "slug">>(`SELECT product_id AS "id", name, slug FROM product WHERE product_id = $1`, [(v as unknown as { productId: string }).productId]).then((r) => r.rows[0] ?? null),
    pool.query<VariantImageEntity>(`SELECT variant_image_id AS "id", variant_id AS "variantId", url, public_id AS "publicId", is_main AS "isMain", display_order AS "displayOrder" FROM variant_image WHERE variant_id = $1 ORDER BY display_order ASC`, [v.id]).then((r) => r.rows),
    pool.query<VariantSizeEntity & { sizeValue: number; sizeDescription: string | null; sizeType: string; sizeSizeId: string }>(
      `SELECT vs.variant_size_id AS "id", vs.variant_id AS "variantId", vs.size_id AS "sizeId",
              vs.quantity, vs.sku, vs.is_size_available AS "isSizeAvailable",
              s.value AS "sizeValue", s.description AS "sizeDescription", s.type AS "sizeType"
       FROM variant_size vs JOIN size s ON vs.size_id = s.size_id
       WHERE vs.variant_id = $1 ORDER BY s.value ASC`,
      [v.id]
    ).then((r) => r.rows.map((row) => ({
      id: row.id, variantId: row.variantId, sizeId: row.sizeId,
      quantity: row.quantity, sku: row.sku, isSizeAvailable: row.isSizeAvailable,
      size: { id: row.sizeId, value: row.sizeValue, description: row.sizeDescription, type: row.sizeType } as SizeEntity,
    }))),
  ]);
  const price = Number(v.price) || 0;
  const costPrice = Number(v.costPrice) || 0;
  const percentDiscount = Math.min(
    100,
    Math.max(0, Number(v.percentDiscount) || 0),
  );
  const priceFinal = Math.round(price * (1 - percentDiscount / 100));
  const profit = priceFinal - costPrice;

  return {
    ...v,
    price,
    costPrice,
    percentDiscount,
    priceFinal,
    profit,
    color,
    product,
    images,
    sizes,
  };
}

export const variantRepository = {
  listActive(skip: number, limit: number) {
    return Promise.all([
      selectList<VariantEntity>(NS, "listActive", { limit, offset: skip }),
      selectOne<{ count: string }>(NS, "countActive", {}),
    ]).then(async ([rows, cnt]) => {
      const enriched = await Promise.all(rows.map(enrichVariant));
      return [enriched, Number(cnt?.count ?? 0)] as [VariantWithRelations[], number];
    });
  },

  listDeleted(skip: number, limit: number) {
    return Promise.all([
      selectList<VariantEntity>(NS, "listDeleted", { limit, offset: skip }),
      selectOne<{ count: string }>(NS, "countDeleted", {}),
    ]).then(async ([rows, cnt]) => {
      const enriched = await Promise.all(rows.map(enrichVariant));
      return [enriched, Number(cnt?.count ?? 0)] as [VariantWithRelations[], number];
    });
  },

  findActiveById(id: string) {
    return fetchVariantFull(id);
  },

  findActiveByIdPlain(id: string) {
    return selectOne<VariantEntity>(NS, "findActiveByIdPlain", { id });
  },

  findTrashedById(id: string) {
    return selectOne<VariantEntity>(NS, "findTrashedById", { id });
  },

  async findByProductId(productId: string) {
    const rows = await selectList<VariantEntity>(NS, "findByProductId", { productId });
    return Promise.all(rows.map(enrichVariant));
  },

  findActiveProduct(id: string) {
    return selectOne<Pick<ProductEntity, "id" | "name" | "slug" | "deletedAt">>(NS, "findActiveProduct", { id });
  },

  findActiveColor(id: string) {
    return selectOne<ColorEntity>(NS, "findActiveColor", { id });
  },

  async create(data: {
    productId: string;
    colorId: string;
    price: number;
    costPrice: number;
    percentDiscount?: number;
    isActive?: boolean;
    sizes?: { sizeId: string; quantity: number; sku?: string; isSizeAvailable?: boolean }[];
    images?: { url: string; publicId: string; isMain: boolean; displayOrder: number }[];
  }) {
    return withTransaction(async (tx: PoolClient) => {
      const res = await tx.query<VariantEntity>(
        `INSERT INTO variant (product_id, color_id, price, cost_price, percent_discount, is_active, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())
         RETURNING variant_id AS "id", product_id AS "productId", color_id AS "colorId",
                   price, cost_price AS "costPrice", percent_discount AS "percentDiscount",
                   is_active AS "isActive", deleted_at AS "deletedAt",
                   created_at AS "createdAt", updated_at AS "updatedAt"`,
        [data.productId, data.colorId, data.price, data.costPrice, data.percentDiscount ?? 0, data.isActive ?? true],
      );
      const variant = res.rows[0];

      if (data.sizes?.length) {
        for (const s of data.sizes) {
          await tx.query(
            `INSERT INTO variant_size (variant_id, size_id, quantity, sku, is_size_available) VALUES ($1, $2, $3, $4, $5)`,
            [variant.id, s.sizeId, s.quantity, s.sku ?? null, s.isSizeAvailable ?? true],
          );
        }
      }

      if (data.images?.length) {
        for (const img of data.images) {
          await tx.query(
            `INSERT INTO variant_image (variant_id, url, public_id, is_main, display_order) VALUES ($1, $2, $3, $4, $5)`,
            [variant.id, img.url, img.publicId, img.isMain, img.displayOrder],
          );
        }
      }

      return fetchVariantFull(variant.id);
    });
  },

  runTransaction<T>(fn: (client: PoolClient) => Promise<T>) {
    return withTransaction(fn);
  },

  async updateInTransaction(
    tx: PoolClient,
    id: string,
    variantData: Record<string, unknown>,
    sizes?: Array<{ sizeId: string; quantity: number; sku?: string; isSizeAvailable?: boolean }>,
  ) {
    if (sizes) {
      await tx.query(`DELETE FROM variant_size WHERE variant_id = $1`, [id]);
      for (const s of sizes) {
        await tx.query(
          `INSERT INTO variant_size (variant_id, size_id, quantity, sku, is_size_available) VALUES ($1, $2, $3, $4, $5)`,
          [id, s.sizeId, s.quantity, s.sku ?? null, s.isSizeAvailable ?? true],
        );
      }
    }

    const setClauses: string[] = ["updated_at = NOW()"];
    const values: unknown[] = [];
    let idx = 1;
    const colMap: Record<string, string> = { colorId: "color_id", price: "price", costPrice: "cost_price", percentDiscount: "percent_discount", isActive: "is_active" };
    for (const [key, val] of Object.entries(variantData)) {
      const col = colMap[key];
      if (col && val !== undefined) { setClauses.push(`${col} = $${idx++}`); values.push(val); }
    }
    values.push(id);
    await tx.query(`UPDATE variant SET ${setClauses.join(", ")} WHERE variant_id = $${idx}`, values);
    return fetchVariantFull(id);
  },

  softDelete(id: string, deletedById: string) {
    return execute(NS, "softDelete", { id, deletedById });
  },

  restore(id: string) {
    return execute(NS, "restore", { id });
  },

  updateStatus(id: string, isActive: boolean) {
    return execute(NS, "updateStatus", { id, isActive });
  },

  findMaxImageDisplayOrder(variantId: string) {
    return selectOne<VariantImageEntity>(NS, "findMaxImageDisplayOrder", { variantId });
  },

  hasMainImage(variantId: string) {
    return selectOne<VariantImageEntity>(NS, "findMainImage", { variantId });
  },

  async createManyImages(data: { variantId: string; url: string; publicId: string; isMain: boolean; displayOrder: number }[]) {
    for (const img of data) {
      await pool.query(
        `INSERT INTO variant_image (variant_id, url, public_id, is_main, display_order) VALUES ($1, $2, $3, $4, $5)`,
        [img.variantId, img.url, img.publicId, img.isMain, img.displayOrder],
      );
    }
    return { count: data.length };
  },

  listImages(variantId: string) {
    return selectList<VariantImageEntity>(NS, "listImages", { variantId });
  },

  findImage(variantId: string, imageId: string) {
    return selectOne<VariantImageEntity>(NS, "findImage", { variantId, imageId });
  },

  findFirstImage(variantId: string) {
    return selectOne<VariantImageEntity>(NS, "findFirstImage", { variantId });
  },

  deleteImage(imageId: string) {
    return execute(NS, "deleteImage", { imageId });
  },

  setImageMain(imageId: string) {
    return execute(NS, "setImageMain", { imageId });
  },

  clearMainImages(variantId: string) {
    return execute(NS, "clearMainImages", { variantId });
  },

  async reorderImages(variantId: string, imageOrders: Array<{ id: string; displayOrder: number }>) {
    for (const item of imageOrders) {
      await pool.query(
        `UPDATE variant_image SET display_order = $1 WHERE variant_image_id = $2 AND variant_id = $3`,
        [item.displayOrder, item.id, variantId],
      );
    }
  },
};
