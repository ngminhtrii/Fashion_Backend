import type { Prisma } from '@prisma/client';

type ReportPeriodType = 'week' | 'month' | 'year';

/** All registered accounts (matches admin user management list). */
export const DASHBOARD_USER_FILTER: Prisma.UserWhereInput = {};

/** Orders counted for "Tổng đơn hàng" (excludes cancelled/refunded). */
export const DASHBOARD_ACTIVE_ORDER_FILTER: Prisma.OrderWhereInput = {
  status: { notIn: ['cancelled', 'refunded'] },
};

/** Orders included in revenue / cost / charts (fulfilled sales). */
export const DASHBOARD_REVENUE_ORDER_FILTER: Prisma.OrderWhereInput = {
  status: 'completed',
};

export const roundMargin = (revenue: number, profit: number): number =>
  revenue > 0 ? Math.round((profit / revenue) * 10000) / 100 : 0;

export const getReportDateRange = (
  period: ReportPeriodType,
): { start: Date; end: Date; startDate: string; endDate: string } => {
  const end = new Date();
  end.setHours(23, 59, 59, 999);

  const start = new Date();
  start.setHours(0, 0, 0, 0);

  if (period === 'week') {
    start.setDate(start.getDate() - 6);
  } else if (period === 'month') {
    start.setDate(1);
  } else {
    start.setMonth(0, 1);
  }

  const toDateString = (d: Date) => d.toISOString().slice(0, 10);

  return {
    start,
    end,
    startDate: toDateString(start),
    endDate: toDateString(end),
  };
};

export const parseDateRange = (
  startDate?: string,
  endDate?: string,
): { start: Date; end: Date; startDate: string; endDate: string } => {
  const end = endDate ? new Date(endDate) : new Date();
  end.setHours(23, 59, 59, 999);

  const start = startDate
    ? new Date(startDate)
    : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  start.setHours(0, 0, 0, 0);

  const toDateString = (d: Date) => d.toISOString().slice(0, 10);

  return {
    start,
    end,
    startDate: toDateString(start),
    endDate: toDateString(end),
  };
};

export const resolveTopProductsDateRange = (
  reportPeriodType?: string,
  startDate?: string,
  endDate?: string,
): { start: Date; end: Date; startDate: string; endDate: string; reportPeriodType: ReportPeriodType } => {
  if (startDate || endDate) {
    const range = parseDateRange(startDate, endDate);
    return { ...range, reportPeriodType: 'month' };
  }

  const period: ReportPeriodType =
    reportPeriodType === 'week' || reportPeriodType === 'year' ? reportPeriodType : 'month';

  return { ...getReportDateRange(period), reportPeriodType: period };
};
