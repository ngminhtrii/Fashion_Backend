import type { UserRole } from "../constants/domain-values";

export type { UserRole };

/**
 * Giá trị vai trò hệ thống
 * @returns USER_ROLE
 */
export const USER_ROLE = {
  USER: "user",
  ADMIN: "admin",
  SHIPPER: "shipper",
} as const satisfies Record<"USER" | "ADMIN" | "SHIPPER", UserRole>;

/**
 * Kiểm tra role có phải quản trị viên.
 * @param role - vai trò từ JWT hoặc DB
 * @return true nếu là admin
 */
export const isAdminRole = (role: string): role is typeof USER_ROLE.ADMIN =>
  role === USER_ROLE.ADMIN;

/**
 * Kiểm tra role có phải người dùng thường.
 * @param role - vai trò từ JWT hoặc DB
 * @return true nếu là user
 */
export const isUserRole = (role: string): role is typeof USER_ROLE.USER =>
  role === USER_ROLE.USER;

/**
 * Kiểm tra role có phải shipper.
 * @param role - vai trò từ JWT hoặc DB
 * @return true nếu là shipper
 */
export const isShipperRole = (role: string): role is typeof USER_ROLE.SHIPPER =>
  role === USER_ROLE.SHIPPER;
