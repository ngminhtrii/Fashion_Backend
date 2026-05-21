import { Request, Response, NextFunction } from "express";
import prisma from "../config/database";
import { successResponse } from "../common/utils/response";
import {
  DASHBOARD_ACTIVE_ORDER_FILTER,
  DASHBOARD_REVENUE_ORDER_FILTER,
  DASHBOARD_USER_FILTER,
  parseDateRange,
  resolveTopProductsDateRange,
  roundMargin,
} from "../service/dashboard.service";

/**
 * Gửi dữ liệu dashboard
 * @param res - Response
 * @param payload - Dữ liệu dashboard
 * @param message - Thông báo
 * @returns void
 */
const sendDashboardPayload = (
  res: Response,
  payload: Record<string, unknown>,
  message: string,
): Response =>
  res.status(200).json({
    success: true,
    message,
    ...payload,
  });

/**
 * Lấy tổng quan dashboard
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getOverview = async (
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const [totalProducts, totalUsers, totalOrders, revenueData, costData] =
      await Promise.all([
        prisma.product.count({ where: { deletedAt: null } }),
        prisma.user.count({ where: DASHBOARD_USER_FILTER }),
        prisma.order.count({ where: DASHBOARD_ACTIVE_ORDER_FILTER }),
        prisma.order.aggregate({
          where: DASHBOARD_REVENUE_ORDER_FILTER,
          _sum: { totalAfterDiscountAndShipping: true },
        }),
        prisma.$queryRaw<{ total: bigint }[]>`
        SELECT COALESCE(SUM(oi.quantity * v.cost_price), 0) AS total
        FROM "order_item" oi
        JOIN "variant" v ON oi.variant_id = v.variant_id
        JOIN "order" o ON oi.order_id = o.order_id
        WHERE o.status = 'completed'
      `,
      ]);

    const totalRevenue = Number(
      revenueData._sum.totalAfterDiscountAndShipping || 0,
    );
    const totalCost = Number(costData[0]?.total || 0);
    const totalProfit = totalRevenue - totalCost;

    successResponse(
      res,
      {
        totalProducts,
        totalUsers,
        totalOrders,
        totalRevenue,
        totalCost,
        totalProfit,
        profitMargin: roundMargin(totalRevenue, totalProfit),
      },
      "Overview retrieved",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy doanh thu hàng ngày
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getDailyRevenue = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { start, end, startDate, endDate } = parseDateRange(
      req.query.startDate as string | undefined,
      req.query.endDate as string | undefined,
    );

    const rows = await prisma.$queryRaw<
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

    const data = rows.map((row) => {
      const revenue = Number(row.revenue);
      const cost = Number(row.cost);
      const profit = revenue - cost;

      const reportDateValue =
        row.report_date instanceof Date
          ? row.report_date
          : new Date(String(row.report_date));

      return {
        reportDate: Number.isNaN(reportDateValue.getTime())
          ? String(row.report_date).slice(0, 10)
          : reportDateValue.toLocaleDateString("en-CA"),
        revenue,
        cost,
        profit,
        profitMargin: roundMargin(revenue, profit),
        orderCount: Number(row.order_count),
      };
    });

    const totalRevenue = data.reduce((sum, item) => sum + item.revenue, 0);
    const totalCost = data.reduce((sum, item) => sum + item.cost, 0);
    const totalProfit = totalRevenue - totalCost;
    const totalOrders = data.reduce((sum, item) => sum + item.orderCount, 0);

    sendDashboardPayload(
      res,
      {
        data,
        summary: {
          totalRevenue,
          totalCost,
          totalProfit,
          totalOrders,
          profitMargin: roundMargin(totalRevenue, totalProfit),
          reportingDateRange: { startDate, endDate },
        },
      },
      "Daily revenue retrieved",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy doanh thu hàng tháng
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getMonthlyRevenue = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const year =
      parseInt(req.query.year as string, 10) || new Date().getFullYear();

    const rows = await prisma.$queryRaw<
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

    const data = Array.from({ length: 12 }, (_, index) => {
      const month = index + 1;
      const found = rows.find((row) => row.month === month);
      const revenue = found ? Number(found.revenue) : 0;
      const cost = found ? Number(found.cost) : 0;
      const profit = revenue - cost;

      return {
        month,
        revenue,
        cost,
        profit,
        profitMargin: roundMargin(revenue, profit),
        orderCount: found ? Number(found.order_count) : 0,
      };
    });

    const totalYearlyRevenue = data.reduce(
      (sum, item) => sum + item.revenue,
      0,
    );
    const totalYearlyCost = data.reduce((sum, item) => sum + item.cost, 0);
    const totalYearlyProfit = totalYearlyRevenue - totalYearlyCost;
    const totalYearlyOrders = data.reduce(
      (sum, item) => sum + item.orderCount,
      0,
    );

    sendDashboardPayload(
      res,
      {
        data,
        year,
        summary: {
          totalYearlyRevenue,
          totalYearlyCost,
          totalYearlyProfit,
          totalYearlyOrders,
          yearlyProfitMargin: roundMargin(
            totalYearlyRevenue,
            totalYearlyProfit,
          ),
        },
      },
      "Monthly revenue retrieved",
    );
  } catch (err) {
    next(err);
  }
};

/**
 * Lấy sản phẩm bán chạy nhất
 * @param req - Request
 * @param res - Response
 * @param next - Next function
 * @returns void
 */
export const getTopSellingProducts = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const limit = parseInt(req.query.limit as string, 10) || 10;
    const { start, end, startDate, endDate, reportPeriodType } =
      resolveTopProductsDateRange(
        req.query.reportPeriodType as string | undefined,
        req.query.startDate as string | undefined,
        req.query.endDate as string | undefined,
      );

    const rows = await prisma.$queryRaw<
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

    const totalQuantity = rows.reduce(
      (sum, row) => sum + Number(row.totalQty),
      0,
    );

    const data = rows.map((row) => {
      const totalRevenue = Number(row.totalRevenue);
      const totalCost = Number(row.totalCost);
      const totalProfit = totalRevenue - totalCost;
      const totalQty = Number(row.totalQty);

      return {
        productId: row.productId,
        productName: row.productName,
        totalQuantity: totalQty,
        totalRevenue,
        totalCost,
        totalProfit,
        productImageUrl: row.productImageUrl || "",
        quantitySharePercent:
          totalQuantity > 0
            ? Math.round((totalQty / totalQuantity) * 10000) / 100
            : 0,
        profitMargin: roundMargin(totalRevenue, totalProfit),
      };
    });

    const aggregateRevenue = data.reduce(
      (sum, item) => sum + item.totalRevenue,
      0,
    );
    const aggregateCost = data.reduce((sum, item) => sum + item.totalCost, 0);
    const aggregateProfit = aggregateRevenue - aggregateCost;

    sendDashboardPayload(
      res,
      {
        data,
        reportPeriodType,
        summary: {
          totalQuantity,
          totalRevenue: aggregateRevenue,
          totalCost: aggregateCost,
          totalProfit: aggregateProfit,
          profitMargin: roundMargin(aggregateRevenue, aggregateProfit),
          reportingDateRange: { startDate, endDate },
        },
      },
      "Top selling products retrieved",
    );
  } catch (err) {
    next(err);
  }
};
