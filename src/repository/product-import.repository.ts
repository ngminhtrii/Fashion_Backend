import type { PoolClient } from "pg";
import { pool } from "../config/database";
import { withTransaction } from "../config/sql-mapper";
import { AppError } from "../exceptions/app-error";
import type { ImportCatalogs, ImportProductDraft } from "../service/product/product-import.logic";

export type ImportProductWrite = ImportProductDraft & { slug: string };

type CategoryRow = { id: string; name: string; type: string };
type NamedRow = { id: string; name: string };
type SizeRow = { id: string; value: string; type: string };

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: string }).code === "23505";

export const productImportRepository = {
  async loadCatalogs(): Promise<
    Pick<ImportCatalogs, "categories" | "brands" | "colors" | "sizes">
  > {
    const [categories, brands, colors, sizes] = await Promise.all([
      pool.query<CategoryRow>(
        `SELECT category_id AS id, name, type
         FROM category
         WHERE deleted_at IS NULL AND is_active = true`,
      ),
      pool.query<NamedRow>(
        `SELECT brand_id AS id, name
         FROM brand
         WHERE deleted_at IS NULL AND is_active = true`,
      ),
      pool.query<NamedRow>(
        `SELECT color_id AS id, name
         FROM color
         WHERE deleted_at IS NULL`,
      ),
      pool.query<SizeRow>(
        `SELECT size_id AS id, value, type
         FROM size
         WHERE deleted_at IS NULL`,
      ),
    ]);

    return {
      categories: categories.rows,
      brands: brands.rows,
      colors: colors.rows,
      sizes: sizes.rows.map((row) => ({
        ...row,
        value: String(row.value).trim(),
      })),
    };
  },

  async findExistingProductCodes(codes: number[]): Promise<number[]> {
    if (codes.length === 0) return [];
    const result = await pool.query<{ code: number }>(
      `SELECT product_code AS code
       FROM product
       WHERE product_code = ANY($1::int[])`,
      [codes],
    );
    return result.rows.map((row) => Number(row.code));
  },

  async findExistingSkus(skus: string[]): Promise<string[]> {
    if (skus.length === 0) return [];
    const result = await pool.query<{ sku: string }>(
      `SELECT sku
       FROM variant_size
       WHERE sku IS NOT NULL AND lower(sku) = ANY($1::text[])`,
      [skus.map((sku) => sku.toLowerCase())],
    );
    return result.rows.map((row) => row.sku);
  },

  async findExistingSlugs(slugs: string[]): Promise<string[]> {
    if (slugs.length === 0) return [];
    const result = await pool.query<{ slug: string }>(
      `SELECT slug FROM product WHERE slug = ANY($1::text[])`,
      [slugs],
    );
    return result.rows.map((row) => row.slug);
  },

  async insertAll(products: ImportProductWrite[]): Promise<void> {
    try {
      await withTransaction(async (client) => {
        await assertStillAvailable(client, products);
        for (const product of products) {
          const inserted = await client.query<{ id: string }>(
            `INSERT INTO product (
               product_code, name, slug, description, category_id, brand_id, updated_at
             )
             VALUES ($1, $2, $3, $4, $5, $6, NOW())
             RETURNING product_id AS id`,
            [
              product.productCode,
              product.name,
              product.slug,
              product.description,
              product.categoryId,
              product.brandId,
            ],
          );
          const productId = inserted.rows[0]?.id;
          if (!productId) throw new Error("Product import insert failed");

          for (const variant of product.variants) {
            const variantInserted = await client.query<{ id: string }>(
              `INSERT INTO variant (
                 product_id, color_id, price, cost_price, percent_discount, is_active, updated_at
               )
               VALUES ($1, $2, $3, $4, $5, true, NOW())
               RETURNING variant_id AS id`,
              [
                productId,
                variant.colorId,
                variant.price,
                variant.costPrice,
                variant.percentDiscount,
              ],
            );
            const variantId = variantInserted.rows[0]?.id;
            if (!variantId) throw new Error("Variant import insert failed");

            for (const size of variant.sizes) {
              await client.query(
                `INSERT INTO variant_size (
                   variant_id, size_id, quantity, sku, is_size_available
                 )
                 VALUES ($1, $2, $3, $4, true)`,
                [variantId, size.sizeId, size.quantity, size.sku],
              );
            }
          }
        }
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (isUniqueViolation(error)) {
        throw new AppError(
          "Mã sản phẩm hoặc đường dẫn vừa bị trùng. Xem lại file rồi nhập lại",
          409,
        );
      }
      throw error;
    }
  },
};

const assertStillAvailable = async (
  client: PoolClient,
  products: ImportProductWrite[],
) => {
  const codes = products.map((product) => product.productCode);
  const slugs = products.map((product) => product.slug);
  const skus = products.flatMap((product) =>
    product.variants.flatMap((variant) =>
      variant.sizes.map((size) => size.sku.toLowerCase()),
    ),
  );

  const [codeHit, slugHit, skuHit] = await Promise.all([
    client.query(
      `SELECT 1 FROM product WHERE product_code = ANY($1::int[]) LIMIT 1`,
      [codes],
    ),
    client.query(`SELECT 1 FROM product WHERE slug = ANY($1::text[]) LIMIT 1`, [
      slugs,
    ]),
    client.query(
      `SELECT 1 FROM variant_size
       WHERE sku IS NOT NULL AND lower(sku) = ANY($1::text[])
       LIMIT 1`,
      [skus],
    ),
  ]);

  if (codeHit.rowCount || slugHit.rowCount || skuHit.rowCount) {
    throw new AppError(
      "Một mã sản phẩm, SKU hoặc đường dẫn trong file vừa được tạo. Xem lại rồi nhập lại",
      409,
    );
  }
};
