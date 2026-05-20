import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.middleware';
import { successResponse } from '../common/utils/response';
import { asyncHandler } from '../common/utils/async-handler';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyOtpSchema,
} from '../dto/auth/auth.schemas';
import { authService } from '../service/auth.service';
import { readPathParam } from '../common/utils/request';

const setRefreshTokenCookie = (res: Response, token: string): void => {
  res.cookie('refreshToken', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

export const register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await authService.register(registerSchema.parse(req.body));
  successResponse(res, result.data, result.message, result.statusCode ?? 200);
});

export const verifyOtp = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await authService.verifyOtp(verifyOtpSchema.parse(req.body));
  successResponse(res, result.data, result.message);
});

export const login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await authService.login(
    loginSchema.parse(req.body),
    (req.headers['user-agent'] as string) || '',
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
});

export const getMe = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await authService.getMe(req.user!.id);
  successResponse(res, result.data, result.message);
});

export const updateMe = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await authService.updateMe(req.user!.id, updateProfileSchema.parse(req.body));
  successResponse(res, result.data, result.message);
});

export const deleteMe = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await authService.deleteMe(req.user!.id);
  res.clearCookie('refreshToken');
  successResponse(res, result.data, result.message);
});

export const logout = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await authService.logout(req.cookies?.refreshToken);
  res.clearCookie('refreshToken');
  successResponse(res, result.data, result.message);
});

export const refreshToken = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await authService.refreshToken(req.cookies?.refreshToken);
  successResponse(res, result.data, result.message);
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await authService.forgotPassword(forgotPasswordSchema.parse(req.body));
  successResponse(res, result.data, result.message);
});

export const resetPassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
  const result = await authService.resetPassword(resetPasswordSchema.parse(req.body));
  res.clearCookie('refreshToken');
  successResponse(res, result.data, result.message);
});

export const changePassword = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await authService.changePassword(
    req.user!.id,
    changePasswordSchema.parse(req.body),
  );
  successResponse(res, result.data, result.message);
});

export const getSessions = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const result = await authService.getSessions(req.user!.id);
  successResponse(res, result.data, result.message);
});

export const revokeSession = asyncHandler(async (req: AuthRequest, res: Response): Promise<void> => {
  const sessionId = readPathParam(req.params.id, 'session id');
  const result = await authService.revokeSession(req.user!.id, sessionId);
  successResponse(res, result.data, result.message);
});
