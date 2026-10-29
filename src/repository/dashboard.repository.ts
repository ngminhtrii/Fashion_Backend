import { pool } from "../config/database";
import { selectOne } from "../config/sql-mapper";

export const dashboardRepository = {
  countProducts() {
    return selectOne<{ count: string }>("DashboardMapper", "countProducts", {})
      .then((r) => Number(r?.count ?? 0));
  },

  countUsers() {
    return selectOne<{ count: string }>("DashboardMapper", "countUsers", {})
      .then((r) => Number(r?.count ?? 0));
  },

  countActiveOrders() {
    return selectOne<{ count: string }>("DashboardMapper", "countActiveOrders", {})
      .then((r) => Number(r?.count ?? 0));
  },

  aggregateRevenue() {
    return selectOne<{ total: string }>("DashboardMapper", "sumRevenue", {})
      .then((r) => ({ _sum: { totalAfterDiscountAndShipping: Number(r?.total ?? 0) } }));
  },

  aggregateCompletedOrderCost() {
    return pool.query<{ total: string }>(
      `SELECT COALESCE(SUM(oi.quantity * v.cost_price), 0) AS total
       FROM order_item oi
       JOIN variant v ON oi.variant_id = v.variant_id
       JOIN "order" o ON oi.order_id = o.order_id
       WHERE o.status IN ('delivered', 'completed')`,
    ).then((r) => [{ total: BigInt(Math.round(Number(r.rows[0]?.total ?? 0))) }]);
  },

  fetchDailyRevenueRows(start: Date, end: Date) {
    return pool.query<{
      report_date: Date;
      revenue: string;
      cost: string;
      order_count: string;
    }>(
      `SELECT
        d.report_date,
        d.revenue,
        COALESCE(c.cost, 0) AS cost,
        d.order_count
       FROM (
         SELECT
           DATE(created_at) AS report_date,
           COALESCE(SUM(total_after_discount_and_shipping), 0) AS revenue,
           COUNT(*)::bigint AS order_count
         FROM "order"
         WHERE status IN ('delivered', 'completed')
           AND created_at >= $1
           AND created_at <= $2
         GROUP BY DATE(created_at)
       ) d
       LEFT JOIN (
         SELECT
           DATE(o.created_at) AS report_date,
           COALESCE(SUM(oi.quantity * v.cost_price), 0) AS cost
         FROM order_item oi
         JOIN variant v ON oi.variant_id = v.variant_id
         JOIN "order" o ON oi.order_id = o.order_id
         WHERE o.status IN ('delivered', 'completed')
           AND o.created_at >= $1
           AND o.created_at <= $2
         GROUP BY DATE(o.created_at)
       ) c ON d.report_date = c.report_date
       ORDER BY d.report_date ASC`,
      [start, end],
    ).then((r) => r.rows.map((row) => ({
      report_date: row.report_date,
      revenue: BigInt(Math.round(Number(row.revenue))),
      cost: BigInt(Math.round(Number(row.cost))),
      order_count: BigInt(Number(row.order_count)),
    })));
  },

  fetchMonthlyRevenueRows(year: number) {
    return pool.query<{
      month: number;
      revenue: string;
      cost: string;
      order_count: string;
    }>(
      `SELECT
        m.month,
        m.revenue,
        COALESCE(c.cost, 0) AS cost,
        m.order_count
       FROM (
         SELECT
           EXTRACT(MONTH FROM created_at)::int AS month,
           COALESCE(SUM(total_after_discount_and_shipping), 0) AS revenue,
           COUNT(*)::bigint AS order_count
         FROM "order"
         WHERE status IN ('delivered', 'completed')
           AND EXTRACT(YEAR FROM created_at) = $1
         GROUP BY EXTRACT(MONTH FROM created_at)
       ) m
       LEFT JOIN (
         SELECT
           EXTRACT(MONTH FROM o.created_at)::int AS month,
           COALESCE(SUM(oi.quantity * v.cost_price), 0) AS cost
         FROM order_item oi
         JOIN variant v ON oi.variant_id = v.variant_id
         JOIN "order" o ON oi.order_id = o.order_id
         WHERE o.status IN ('delivered', 'completed')
           AND EXTRACT(YEAR FROM o.created_at) = $1
         GROUP BY EXTRACT(MONTH FROM o.created_at)
       ) c ON m.month = c.month
       ORDER BY m.month ASC`,
      [year],
    ).then((r) => r.rows.map((row) => ({
      month: row.month,
      revenue: BigInt(Math.round(Number(row.revenue))),
      cost: BigInt(Math.round(Number(row.cost))),
      order_count: BigInt(Number(row.order_count)),
    })));
  },

  fetchTopSellingProductRows(start: Date, end: Date, limit: number) {
    return pool.query<{
      productId: string;
      productName: string;
      totalQty: string;
      totalRevenue: string;
      totalCost: string;
      productImageUrl: string | null;
    }>(
      `SELECT
        p.product_id AS "productId",
        p.name AS "productName",
        SUM(oi.quantity) AS "totalQty",
        SUM(oi.quantity * oi.price) AS "totalRevenue",
        SUM(oi.quantity * v.cost_price) AS "totalCost",
        (
          SELECT pi.url
          FROM product_image pi
          WHERE pi.product_id = p.product_id
          ORDER BY pi.is_main DESC, pi.display_order ASC
          LIMIT 1
        ) AS "productImageUrl"
       FROM order_item oi
       JOIN variant v ON oi.variant_id = v.variant_id
       JOIN product p ON v.product_id = p.product_id
       JOIN "order" o ON oi.order_id = o.order_id
       WHERE o.status IN ('delivered', 'completed')
         AND o.created_at >= $1
         AND o.created_at <= $2
       GROUP BY p.product_id, p.name
       ORDER BY "totalQty" DESC
       LIMIT $3`,
      [start, end, limit],
    ).then((r) => r.rows.map((row) => ({
      productId: row.productId,
      productName: row.productName,
      totalQty: BigInt(Number(row.totalQty)),
      totalRevenue: BigInt(Math.round(Number(row.totalRevenue))),
      totalCost: BigInt(Math.round(Number(row.totalCost))),
      productImageUrl: row.productImageUrl,
    })));
  },
};
