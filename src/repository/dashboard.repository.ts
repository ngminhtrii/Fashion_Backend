import prisma from "../config/database";
import {
  DASHBOARD_ACTIVE_ORDER_FILTER,
  DASHBOARD_REVENUE_ORDER_FILTER,
  DASHBOARD_USER_FILTER,
} from "../common/constants/dashboard.constants";

export const dashboardRepository = {
  /**
   * Đếm số lượng sản phẩm
   * @returns Promise<number>
   */
  countProducts() {
    return prisma.product.count({ where: { deletedAt: null } });
  },

  /**
   * Đếm số lượng người dùng
   * @returns Promise<number>
   */
  countUsers() {
    return prisma.user.count({ where: DASHBOARD_USER_FILTER });
  },

  /**
   * Đếm số lượng đơn hàng hoạt động
   * @returns Promise<number>
   */
  countActiveOrders() {
    return prisma.order.count({ where: DASHBOARD_ACTIVE_ORDER_FILTER });
  },

  /**
   * Tính tổng doanh thu
   * @returns Promise<{ total: bigint }>
   */
  aggregateRevenue() {
    return prisma.order.aggregate({
      where: DASHBOARD_REVENUE_ORDER_FILTER,
      _sum: { totalAfterDiscountAndShipping: true },
    });
  },

  /**
   * Tính tổng chi phí đơn hàng hoàn thành
   * @returns Promise<{ total: bigint }>
   */
  aggregateCompletedOrderCost() {
    return prisma.$queryRaw<{ total: bigint }[]>`
      SELECT COALESCE(SUM(oi.quantity * v.cost_price), 0) AS total
      FROM "order_item" oi
      JOIN "variant" v ON oi.variant_id = v.variant_id
      JOIN "order" o ON oi.order_id = o.order_id
      WHERE o.status = 'completed'
    `;
  },

  /**
   * Lấy dữ liệu doanh thu hàng ngày
   * @param start Ngày bắt đầu
   * @param end Ngày kết thúc
   * @returns Promise<{ report_date: Date; revenue: bigint; cost: bigint; order_count: bigint }[]>
   */
  fetchDailyRevenueRows(start: Date, end: Date) {
    return prisma.$queryRaw<
      {
        report_date: Date;
        revenue: bigint;
        cost: bigint;
        order_count: bigint;
      }[]
    >`
      SELECT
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
        WHERE status = 'completed'
          AND created_at >= ${start}
          AND created_at <= ${end}
        GROUP BY DATE(created_at)
      ) d
      LEFT JOIN (
        SELECT
          DATE(o.created_at) AS report_date,
          COALESCE(SUM(oi.quantity * v.cost_price), 0) AS cost
        FROM "order_item" oi
        JOIN "variant" v ON oi.variant_id = v.variant_id
        JOIN "order" o ON oi.order_id = o.order_id
        WHERE o.status = 'completed'
          AND o.created_at >= ${start}
          AND o.created_at <= ${end}
        GROUP BY DATE(o.created_at)
      ) c ON d.report_date = c.report_date
      ORDER BY d.report_date ASC
    `;
  },

  /**
   * Lấy dữ liệu doanh thu hàng tháng
   * @param year Năm
   * @returns Promise<{ month: number; revenue: bigint; cost: bigint; order_count: bigint }[]>
   */
  fetchMonthlyRevenueRows(year: number) {
    return prisma.$queryRaw<
      { month: number; revenue: bigint; cost: bigint; order_count: bigint }[]
    >`
      SELECT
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
        WHERE status = 'completed'
          AND EXTRACT(YEAR FROM created_at) = ${year}
        GROUP BY EXTRACT(MONTH FROM created_at)
      ) m
      LEFT JOIN (
        SELECT
          EXTRACT(MONTH FROM o.created_at)::int AS month,
          COALESCE(SUM(oi.quantity * v.cost_price), 0) AS cost
        FROM "order_item" oi
        JOIN "variant" v ON oi.variant_id = v.variant_id
        JOIN "order" o ON oi.order_id = o.order_id
        WHERE o.status = 'completed'
          AND EXTRACT(YEAR FROM o.created_at) = ${year}
        GROUP BY EXTRACT(MONTH FROM o.created_at)
      ) c ON m.month = c.month
      ORDER BY m.month ASC
    `;
  },

  /**
   * Lấy dữ liệu sản phẩm bán chạy nhất
   * @param start Ngày bắt đầu
   * @param end Ngày kết thúc
   * @param limit Số lượng lấy
   * @returns Promise<{ productId: string; productName: string; totalQty: bigint; totalRevenue: bigint; totalCost: bigint; productImageUrl: string | null }[]>
   */
  fetchTopSellingProductRows(start: Date, end: Date, limit: number) {
    return prisma.$queryRaw<
      {
        productId: string;
        productName: string;
        totalQty: bigint;
        totalRevenue: bigint;
        totalCost: bigint;
        productImageUrl: string | null;
      }[]
    >`
      SELECT
        p.product_id AS "productId",
        p.name AS "productName",
        SUM(oi.quantity) AS "totalQty",
        SUM(oi.quantity * oi.price) AS "totalRevenue",
        SUM(oi.quantity * v.cost_price) AS "totalCost",
        (
          SELECT pi.url
          FROM "product_image" pi
          WHERE pi.product_id = p.product_id
          ORDER BY pi.is_main DESC, pi.display_order ASC
          LIMIT 1
        ) AS "productImageUrl"
      FROM "order_item" oi
      JOIN "variant" v ON oi.variant_id = v.variant_id
      JOIN "product" p ON v.product_id = p.product_id
      JOIN "order" o ON oi.order_id = o.order_id
      WHERE o.status = 'completed'
        AND o.created_at >= ${start}
        AND o.created_at <= ${end}
      GROUP BY p.product_id, p.name
      ORDER BY "totalQty" DESC
      LIMIT ${limit}
    `;
  },
};
