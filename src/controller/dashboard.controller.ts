import { Request, Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { respondSuccess, respondDashboard } from "../common/utils/response";
import { firstQueryString } from "../common/utils/request";
import { dashboardService } from "../service/dashboard.service";

/**
 * Lấy tổng quan dashboard
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getOverview = asyncHandler(
  async (_req: Request, res: Response): Promise<void> => {
    const result = await dashboardService.getOverview();
    respondSuccess(res, result);
  },
);

/**
 * Lấy doanh thu hàng ngày
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getDailyRevenue = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await dashboardService.getDailyRevenue(
      firstQueryString(req.query.startDate),
      firstQueryString(req.query.endDate),
    );
    respondDashboard(res, result);
  },
);

/**
 * Lấy doanh thu hàng tháng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getMonthlyRevenue = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const yearRaw = firstQueryString(req.query.year);
    const year = yearRaw ? parseInt(yearRaw, 10) : undefined;
    const result = await dashboardService.getMonthlyRevenue(
      Number.isNaN(year) ? undefined : year,
    );
    respondDashboard(res, result);
  },
);

/**
 * Lấy sản phẩm bán chạy nhất
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getTopSellingProducts = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const limitRaw = firstQueryString(req.query.limit);
    const limit = limitRaw ? parseInt(limitRaw, 10) : undefined;
    const result = await dashboardService.getTopSellingProducts({
      limit: Number.isNaN(limit) ? undefined : limit,
      reportPeriodType: firstQueryString(req.query.reportPeriodType),
      startDate: firstQueryString(req.query.startDate),
      endDate: firstQueryString(req.query.endDate),
    });
    respondDashboard(res, result);
  },
);
