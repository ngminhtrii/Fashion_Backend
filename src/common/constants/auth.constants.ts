import type { Role } from "@prisma/client";

/**
 * Vai trò người dùng
 * @returns UserRole
 */
export type UserRole = Role;

/**
 * Giá trị vai trò hệ thống
 * @returns USER_ROLE
 */
export const USER_ROLE = {
  USER: "user",
  ADMIN: "admin",
} as const satisfies Record<"USER" | "ADMIN", UserRole>;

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
