import { Response, NextFunction } from "express";
import { AuthRequest } from "./auth.middleware";
import { errorResponse } from "../common/utils/response";
import { isAdminRole, isShipperRole } from "../common/constants/auth.constants";

/**
 * Yêu cầu quản trị viên
 * @param req - request
 * @param res - response
 * @param next - next function
 * @returns void
 */
export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.user) {
    errorResponse(res, "Yêu cầu đăng nhập", 401);
    return;
  }

  if (!isAdminRole(req.user.role)) {
    errorResponse(res, "Chỉ quản trị viên mới được truy cập", 403);
    return;
  }

  next();
};

/**
 * Yêu cầu shipper (admin được phép xem để kiểm tra UI).
 */
export const requireShipper = (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.user) {
    errorResponse(res, "Yêu cầu đăng nhập", 401);
    return;
  }

  if (!isShipperRole(req.user.role) && !isAdminRole(req.user.role)) {
    errorResponse(res, "Chỉ shipper mới được truy cập", 403);
    return;
  }

  next();
};
