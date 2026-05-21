import { Request, Response } from "express";
import { AuthRequest } from "../middleware/auth.middleware";
import { successResponse, respondSuccess } from "../common/utils/response";
import { asyncHandler } from "../common/utils/async-handler";
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyOtpSchema,
} from "../dto/auth/auth.schemas";
import { authService } from "../service/auth.service";
import { readPathParam } from "../common/utils/request";

const setRefreshTokenCookie = (res: Response, token: string): void => {
  res.cookie("refreshToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

/**
 * Đăng ký tài khoản
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const register = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await authService.register(registerSchema.parse(req.body));
    respondSuccess(res, result);
  },
);

/**
 * Xác minh OTP
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const verifyOtp = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await authService.verifyOtp(verifyOtpSchema.parse(req.body));
    respondSuccess(res, result);
  },
);

/**
 * Đăng nhập
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const login = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await authService.login(
      loginSchema.parse(req.body),
      (req.headers["user-agent"] as string) || "",
      req.ip,
    );
    setRefreshTokenCookie(res, result.data.refreshToken);
    successResponse(
      res,
      {
        accessToken: result.data.accessToken,
        refreshToken: result.data.refreshToken,
        user: result.data.user,
      },
      result.message,
    );
  },
);

/**
 * Lấy thông tin người dùng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getMe = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await authService.getMe(req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Cập nhật thông tin người dùng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateMe = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await authService.updateMe(
      req.user!.id,
      updateProfileSchema.parse(req.body),
    );
    respondSuccess(res, result);
  },
);

/**
 * Xóa tài khoản người dùng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const deleteMe = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await authService.deleteMe(req.user!.id);
    res.clearCookie("refreshToken");
    respondSuccess(res, result);
  },
);

/**
 * Đăng xuất
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const logout = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await authService.logout(req.cookies?.refreshToken);
    res.clearCookie("refreshToken");
    respondSuccess(res, result);
  },
);

/**
 * Làm mới token
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const refreshToken = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await authService.refreshToken(req.cookies?.refreshToken);
    respondSuccess(res, result);
  },
);

/**
 * Quên mật khẩu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const forgotPassword = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await authService.forgotPassword(
      forgotPasswordSchema.parse(req.body),
    );
    respondSuccess(res, result);
  },
);

/**
 * Đặt lại mật khẩu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const resetPassword = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const result = await authService.resetPassword(
      resetPasswordSchema.parse(req.body),
    );
    res.clearCookie("refreshToken");
    respondSuccess(res, result);
  },
);

/**
 * Đổi mật khẩu
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const changePassword = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await authService.changePassword(
      req.user!.id,
      changePasswordSchema.parse(req.body),
    );
    respondSuccess(res, result);
  },
);

/**
 * Lấy danh sách phiên đăng nhập
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getSessions = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await authService.getSessions(req.user!.id);
    respondSuccess(res, result);
  },
);

/**
 * Hủy phiên đăng nhập
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const revokeSession = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const sessionId = readPathParam(req.params.id, "session id");
    const result = await authService.revokeSession(req.user!.id, sessionId);
    respondSuccess(res, result);
  },
);
