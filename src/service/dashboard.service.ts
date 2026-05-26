import { SuccessMessages } from "../common/constants/success-messages.vi";
import { dashboardRepository } from "../repository/dashboard.repository";

export {
  DASHBOARD_ACTIVE_ORDER_FILTER,
  DASHBOARD_REVENUE_ORDER_FILTER,
  DASHBOARD_USER_FILTER,
} from "../common/constants/dashboard.constants";

type ReportPeriodType = "week" | "month" | "year";

/**
 * Tính toán lợi nhuận trên doanh thu
 * @param revenue Doanh thu
 * @param profit Lợi nhuận
 * @returns Số lợi nhuận trên doanh thu
 */
export const roundMargin = (revenue: number, profit: number): number =>
  revenue > 0 ? Math.round((profit / revenue) * 10000) / 100 : 0;

/**
 * Lấy khoảng thời gian báo cáo
 * @param period Loại báo cáo
 * @returns Khoảng thời gian báo cáo
 */
export const getReportDateRange = (
  period: ReportPeriodType,
): { start: Date; end: Date; startDate: string; endDate: string } => {
  const end = new Date();
  end.setHours(23, 59, 59, 999);

  const start = new Date();
  start.setHours(0, 0, 0, 0);

  if (period === "week") {
    start.setDate(start.getDate() - 6);
  } else if (period === "month") {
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

/**
 * Phân tích khoảng thời gian
 * @param startDate Ngày bắt đầu
 * @param endDate Ngày kết thúc
 * @returns Khoảng thời gian
 */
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

/**
 * Xác định khoảng thời gian báo cáo sản phẩm bán chạy
 * @param reportPeriodType Loại báo cáo
 * @param startDate Ngày bắt đầu
 * @param endDate Ngày kết thúc
 * @returns Khoảng thời gian báo cáo sản phẩm bán chạy
 */
export const resolveTopProductsDateRange = (
  reportPeriodType?: string,
  startDate?: string,
  endDate?: string,
): {
  start: Date;
  end: Date;
  startDate: string;
  endDate: string;
  reportPeriodType: ReportPeriodType;
} => {
  if (startDate || endDate) {
    const range = parseDateRange(startDate, endDate);
    return { ...range, reportPeriodType: "month" };
  }

  const period: ReportPeriodType =
    reportPeriodType === "week" || reportPeriodType === "year"
      ? reportPeriodType
      : "month";

  return { ...getReportDateRange(period), reportPeriodType: period };
};

/**
 * Định dạng ngày báo cáo
 * @param reportDate Ngày báo cáo
 * @returns Ngày báo cáo định dạng
 */
const formatReportDate = (reportDate: Date | unknown): string => {
  const reportDateValue =
    reportDate instanceof Date ? reportDate : new Date(String(reportDate));
  return Number.isNaN(reportDateValue.getTime())
    ? String(reportDate).slice(0, 10)
    : reportDateValue.toLocaleDateString("en-CA");
};

/**
 * Tính tổng các giá trị
 * @param items Mảng các giá trị
 * @param pick Hàm lấy giá trị
 * @returns Tổng các giá trị
 */
const sumBy = <T>(items: T[], pick: (item: T) => number): number =>
  items.reduce((sum, item) => sum + pick(item), 0);

export const dashboardService = {
  /**
   * Lấy tổng quan dashboard
   * @returns Promise<{ message: string; data: { totalProducts: number; totalUsers: number; totalOrders: number; totalRevenue: number; totalCost: number; totalProfit: number; profitMargin: number } }>
   */
  async getOverview() {
    const [totalProducts, totalUsers, totalOrders, revenueData, costData] =
      await Promise.all([
        dashboardRepository.countProducts(),
        dashboardRepository.countUsers(),
        dashboardRepository.countActiveOrders(),
        dashboardRepository.aggregateRevenue(),
        dashboardRepository.aggregateCompletedOrderCost(),
      ]);

    const totalRevenue = Number(
      revenueData._sum.totalAfterDiscountAndShipping || 0,
    );
    const totalCost = Number(costData[0]?.total || 0);
    const totalProfit = totalRevenue - totalCost;

    return {
      message: SuccessMessages.DASHBOARD_OVERVIEW_RETRIEVED,
      data: {
        totalProducts,
        totalUsers,
        totalOrders,
        totalRevenue,
        totalCost,
        totalProfit,
        profitMargin: roundMargin(totalRevenue, totalProfit),
      },
    };
  },

  /**
   * Lấy doanh thu hàng ngày
   * @param startDate Ngày bắt đầu
   * @param endDate Ngày kết thúc
   * @returns Promise<{ message: string; data: { reportDate: string; revenue: number; cost: number; profit: number; profitMargin: number; orderCount: number }[]; summary: { totalRevenue: number; totalCost: number; totalProfit: number; totalOrders: number; profitMargin: number; reportingDateRange: { startDate: string; endDate: string } } }>
   */
  async getDailyRevenue(startDate?: string, endDate?: string) {
    const {
      start,
      end,
      startDate: startLabel,
      endDate: endLabel,
    } = parseDateRange(startDate, endDate);

    const rows = await dashboardRepository.fetchDailyRevenueRows(start, end);

    const data = rows.map((row) => {
      const revenue = Number(row.revenue);
      const cost = Number(row.cost);
      const profit = revenue - cost;

      return {
        reportDate: formatReportDate(row.report_date),
        revenue,
        cost,
        profit,
        profitMargin: roundMargin(revenue, profit),
        orderCount: Number(row.order_count),
      };
    });

    const totalRevenue = sumBy(data, (item) => item.revenue);
    const totalCost = sumBy(data, (item) => item.cost);
    const totalProfit = totalRevenue - totalCost;
    const totalOrders = sumBy(data, (item) => item.orderCount);

    return {
      message: SuccessMessages.DASHBOARD_DAILY_REVENUE_RETRIEVED,
      data,
      summary: {
        totalRevenue,
        totalCost,
        totalProfit,
        totalOrders,
        profitMargin: roundMargin(totalRevenue, totalProfit),
        reportingDateRange: { startDate: startLabel, endDate: endLabel },
      },
    };
  },

  /**
   * Lấy doanh thu hàng tháng
   * @param year Năm
   * @returns Promise<{ message: string; data: { month: number; revenue: number; cost: number; profit: number; profitMargin: number; orderCount: number }[]; year: number; summary: { totalYearlyRevenue: number; totalYearlyCost: number; totalYearlyProfit: number; totalYearlyOrders: number; yearlyProfitMargin: number } }>
   */
  async getMonthlyRevenue(year?: number) {
    const reportYear = year ?? new Date().getFullYear();
    const rows = await dashboardRepository.fetchMonthlyRevenueRows(reportYear);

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

    const totalYearlyRevenue = sumBy(data, (item) => item.revenue);
    const totalYearlyCost = sumBy(data, (item) => item.cost);
    const totalYearlyProfit = totalYearlyRevenue - totalYearlyCost;
    const totalYearlyOrders = sumBy(data, (item) => item.orderCount);

    return {
      message: SuccessMessages.DASHBOARD_MONTHLY_REVENUE_RETRIEVED,
      data,
      year: reportYear,
      summary: {
        totalYearlyRevenue,
        totalYearlyCost,
        totalYearlyProfit,
        totalYearlyOrders,
        yearlyProfitMargin: roundMargin(totalYearlyRevenue, totalYearlyProfit),
      },
    };
  },

  /**
   * Lấy sản phẩm bán chạy nhất
   * @param options Tham số
   * @returns Promise<{ message: string; data: { productId: string; productName: string; totalQuantity: number; totalRevenue: number; totalCost: number; totalProfit: number; productImageUrl: string; quantitySharePercent: number; profitMargin: number }[]; reportPeriodType: ReportPeriodType; summary: { totalQuantity: number; totalRevenue: number; totalCost: number; totalProfit: number; profitMargin: number; reportingDateRange: { startDate: string; endDate: string } } }>
   */
  async getTopSellingProducts(options: {
    limit?: number;
    reportPeriodType?: string;
    startDate?: string;
    endDate?: string;
  }) {
    const limit = options.limit ?? 10;
    const { start, end, startDate, endDate, reportPeriodType } =
      resolveTopProductsDateRange(
        options.reportPeriodType,
        options.startDate,
        options.endDate,
      );

    const rows = await dashboardRepository.fetchTopSellingProductRows(
      start,
      end,
      limit,
    );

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

    const aggregateRevenue = sumBy(data, (item) => item.totalRevenue);
    const aggregateCost = sumBy(data, (item) => item.totalCost);
    const aggregateProfit = aggregateRevenue - aggregateCost;

    return {
      message: SuccessMessages.DASHBOARD_TOP_PRODUCTS_RETRIEVED,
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
    };
  },
};
