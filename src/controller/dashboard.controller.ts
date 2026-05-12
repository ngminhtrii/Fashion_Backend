import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { successResponse } from '../common/utils/response';

export const getOverview = async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [
      totalProducts,
      totalUsers,
      totalOrders,
      revenueData,
      costData,
    ] = await Promise.all([
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.user.count({ where: { role: 'user' } }),
      prisma.order.count({ where: { status: { not: 'cancelled' } } }),
      prisma.order.aggregate({
        where: { status: 'completed', paymentStatus: 'paid' },
        _sum: { totalAfterDiscountAndShipping: true },
      }),
      prisma.$queryRaw<{ total: bigint }[]>`
        SELECT COALESCE(SUM(oi.quantity * v.cost_price), 0) AS total
        FROM "order_item" oi
        JOIN "variant" v ON oi.variant_id = v.variant_id
        JOIN "order" o ON oi.order_id = o.order_id
        WHERE o.status = 'completed' AND o.payment_status = 'paid'
      `,
    ]);

    const totalRevenue = Number(revenueData._sum.totalAfterDiscountAndShipping || 0);
    const totalCost = Number(costData[0]?.total || 0);
    const totalProfit = totalRevenue - totalCost;
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0;

    successResponse(res, {
      totalProducts,
      totalUsers,
      totalOrders,
      totalRevenue,
      totalCost,
      totalProfit,
      profitMargin: Math.round(profitMargin * 100) / 100,
    }, 'Overview retrieved');
  } catch (err) { next(err); }
};

export const getDailyRevenue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const data = await prisma.$queryRaw<{ date: string; revenue: bigint; orders: bigint }[]>`
      SELECT
        DATE(created_at) AS date,
        COALESCE(SUM(total_after_discount_and_shipping), 0) AS revenue,
        COUNT(*) AS orders
      FROM "order"
      WHERE status = 'completed'
        AND payment_status = 'paid'
        AND created_at >= ${start}
        AND created_at <= ${end}
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `;

    const result = data.map((d: { date: string; revenue: bigint; orders: bigint }) => ({
      date: d.date,
      revenue: Number(d.revenue),
      orders: Number(d.orders),
    }));

    successResponse(res, result, 'Daily revenue retrieved');
  } catch (err) { next(err); }
};

export const getMonthlyRevenue = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const year = parseInt(req.query.year as string) || new Date().getFullYear();

    const data = await prisma.$queryRaw<{ month: number; revenue: bigint; orders: bigint }[]>`
      SELECT
        EXTRACT(MONTH FROM created_at)::int AS month,
        COALESCE(SUM(total_after_discount_and_shipping), 0) AS revenue,
        COUNT(*) AS orders
      FROM "order"
      WHERE status = 'completed'
        AND payment_status = 'paid'
        AND EXTRACT(YEAR FROM created_at) = ${year}
      GROUP BY EXTRACT(MONTH FROM created_at)
      ORDER BY month ASC
    `;

    const allMonths = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      revenue: 0,
      orders: 0,
    }));

    data.forEach((d: { month: number; revenue: bigint; orders: bigint }) => {
      allMonths[d.month - 1] = {
        month: d.month,
        revenue: Number(d.revenue),
        orders: Number(d.orders),
      };
    });

    successResponse(res, allMonths, 'Monthly revenue retrieved');
  } catch (err) { next(err); }
};

export const getTopSellingProducts = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const limit = parseInt(req.query.limit as string) || 10;
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    const data = await prisma.$queryRaw<{ productId: string; productName: string; totalQty: bigint; totalRevenue: bigint }[]>`
      SELECT
        p.product_id AS "productId",
        p.name AS "productName",
        SUM(oi.quantity) AS "totalQty",
        SUM(oi.quantity * oi.price) AS "totalRevenue"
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

    const result = data.map((d: { productId: string; productName: string; totalQty: bigint; totalRevenue: bigint }) => ({
      productId: d.productId,
      productName: d.productName,
      totalQty: Number(d.totalQty),
      totalRevenue: Number(d.totalRevenue),
    }));

    successResponse(res, result, 'Top selling products retrieved');
  } catch (err) { next(err); }
};
