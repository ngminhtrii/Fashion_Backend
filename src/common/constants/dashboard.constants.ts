import type { Prisma } from "@prisma/client";

/**
 * Điều kiện người dùng
 * @returns Prisma.UserWhereInput
 */
export const DASHBOARD_USER_FILTER: Prisma.UserWhereInput = {};

/**
 * Điều kiện đơn hàng hoạt động
 * @returns Prisma.OrderWhereInput
 */
export const DASHBOARD_ACTIVE_ORDER_FILTER: Prisma.OrderWhereInput = {
  status: { notIn: ["cancelled", "refunded"] },
};

/**
 * Điều kiện đơn hàng được tính vào doanh thu / chi phí / biểu đồ
 * @returns Prisma.OrderWhereInput
 */
export const DASHBOARD_REVENUE_ORDER_FILTER: Prisma.OrderWhereInput = {
  status: "completed",
};
