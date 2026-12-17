import type { PoolClient } from "pg";
import { pool } from "../config/database";

const DIGEST_LOCK_KEY = 735_711_422;

export type DigestProductRow = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  price: string | null;
};

export type DigestRecipientRow = {
  id: string;
  name: string;
  email: string;
};

const productFilter = `
  p.deleted_at IS NULL
  AND p.is_active = true
  AND p.created_at >= ($1::timestamptz AT TIME ZONE current_setting('TIMEZONE'))
  AND p.created_at < ($2::timestamptz AT TIME ZONE current_setting('TIMEZONE'))
`;

export const weeklyDigestRepository = {
  async findDigest(weekKey: string, client?: PoolClient) {
    const db = client ?? pool;
    const result = await db.query<{ weekKey: string }>(
      `SELECT week_key AS "weekKey" FROM weekly_product_digest WHERE week_key = $1`,
      [weekKey],
    );
    return result.rows[0] ?? null;
  },

  async countNewProducts(from: Date, to: Date, client?: PoolClient) {
    const db = client ?? pool;
    const result = await db.query<{ count: string }>(
      `SELECT COUNT(*)::int AS count
       FROM product p
       WHERE ${productFilter}`,
      [from, to],
    );
    return Number(result.rows[0]?.count ?? 0);
  },

  async listNewProducts(from: Date, to: Date, limit: number, client?: PoolClient) {
    const db = client ?? pool;
    const result = await db.query<DigestProductRow>(
      `SELECT p.product_id AS id, p.name, p.slug,
              (
                SELECT pi.url
                FROM product_image pi
                WHERE pi.product_id = p.product_id
                ORDER BY pi.is_main DESC, pi.display_order ASC
                LIMIT 1
              ) AS "imageUrl",
              (
                SELECT MIN(v.price * (100 - v.percent_discount) / 100)
                FROM variant v
                WHERE v.product_id = p.product_id
                  AND v.deleted_at IS NULL
                  AND v.is_active = true
              ) AS price
       FROM product p
       WHERE ${productFilter}
       ORDER BY p.created_at DESC
       LIMIT $3`,
      [from, to, limit],
    );
    return result.rows;
  },

  async listRecipients(client?: PoolClient) {
    const db = client ?? pool;
    const result = await db.query<DigestRecipientRow>(
      `SELECT user_id AS id, name, email
       FROM "user"
       WHERE is_active = true
         AND is_verified = true
         AND notify_new_products = true
         AND email <> ''
       ORDER BY user_id ASC`,
    );
    return result.rows;
  },

  async claimWeek(
    data: {
      weekKey: string;
      periodStart: Date;
      periodEnd: Date;
      productCount: number;
      recipientCount: number;
    },
  ): Promise<"exists" | "claimed"> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1)", [DIGEST_LOCK_KEY]);
      const existing = await this.findDigest(data.weekKey, client);
      if (existing) {
        await client.query("COMMIT");
        return "exists";
      }
      await client.query(
        `INSERT INTO weekly_product_digest
           (week_key, period_start, period_end, product_count, recipient_count, sent_at)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [
          data.weekKey,
          data.periodStart,
          data.periodEnd,
          data.productCount,
          data.recipientCount,
        ],
      );
      await client.query("COMMIT");
      return "claimed";
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  },

  async releaseWeek(weekKey: string) {
    await pool.query(`DELETE FROM weekly_product_digest WHERE week_key = $1`, [weekKey]);
  },
};
