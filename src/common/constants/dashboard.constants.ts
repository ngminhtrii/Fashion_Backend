/**
 * Placeholder filter objects.
 * Dashboard repository uses direct SQL queries — these constants
 * are retained for import compatibility only.
 */
export const DASHBOARD_USER_FILTER = {};
export const DASHBOARD_ACTIVE_ORDER_FILTER = { excludeStatuses: ["cancelled", "refunded"] };
export const DASHBOARD_REVENUE_ORDER_FILTER = { status: "delivered" };
