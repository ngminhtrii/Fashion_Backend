import bcrypt from "bcryptjs";
import {
  generateAccessToken,
  generateRefreshToken,
  getRefreshTokenExpiryDate,
  verifyRefreshToken,
} from "../common/utils/jwt";
import { sendOtpEmail } from "../config/mail";
import type {
  ChangePasswordInput,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  UpdateProfileInput,
  VerifyOtpInput,
} from "../dto/auth/auth.schemas";
import { AppError } from "../exceptions/app-error";
import { toAuthUserDto, toSessionDto } from "../mapper/auth.mapper";
import { authRepository } from "../repository/auth.repository";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { SuccessMessages } from "../common/constants/success-messages.vi";

const generateOtp = (): string =>
  Math.floor(100000 + Math.random() * 900000).toString();

const assertUsableOtp = <T extends { code: string; isUsed: boolean; isExpired: boolean }>(
  record: T | null,
  otp: string,
): T => {
  if (!record || record.code !== otp.trim()) {
    throw new AppError(ErrorMessages.OTP_INCORRECT, 400);
  }
  if (record.isUsed) {
    throw new AppError(ErrorMessages.OTP_USED, 400);
  }
  if (record.isExpired) {
    throw new AppError(ErrorMessages.OTP_EXPIRED, 400);
  }
  return record;
};

const detectBrowserName = (userAgent: string): string => {
  const ua = userAgent.toLowerCase();

  if (ua.includes("edg/")) return "Edge";
  if (ua.includes("opr/") || ua.includes("opera")) return "Opera";
  if (ua.includes("chrome/") && !ua.includes("edg/")) return "Chrome";
  if (ua.includes("firefox/")) return "Firefox";
  if (ua.includes("safari/") && !ua.includes("chrome/")) return "Safari";

  return "Unknown";
};

const detectOsName = (userAgent: string): string => {
  const ua = userAgent.toLowerCase();

  if (ua.includes("windows")) return "Windows";
  if (ua.includes("android")) return "Android";
  if (ua.includes("iphone") || ua.includes("ipad") || ua.includes("ios"))
    return "iOS";
  if (ua.includes("mac os x") || ua.includes("macintosh")) return "macOS";
  if (ua.includes("linux")) return "Linux";

  return "Unknown";
};

export const authService = {
  /**
   * Đăng ký tài khoản
   * @param payload Payload
   * @returns Promise<{ data: AuthUserDto; message: string; statusCode: number }>
   */
  async register(payload: RegisterInput) {
    const { name, email, password } = payload;
    const existingUser = await authRepository.findUserByEmail(email);
    if (existingUser) throw new AppError(ErrorMessages.EMAIL_REGISTERED, 409);

    const hashedPassword = await bcrypt.hash(password, 12);
    let user: Awaited<
      ReturnType<typeof authRepository.createRegisteredUser>
    > | null = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        user = await authRepository.createRegisteredUser({
          name,
          email,
          password: hashedPassword,
        });
        break;
      } catch (error) {
        if (
          error instanceof Error &&
          error.message === "USER_CODE_LIMIT_REACHED"
        ) {
          throw new AppError(ErrorMessages.USER_CODE_LIMIT, 500);
        }
        if (
          error instanceof Error &&
          (error as unknown as { code?: string }).code === "23505"
        ) {
          continue;
        }
        throw error;
      }
    }
    if (!user) throw new AppError(ErrorMessages.USER_CODE_GENERATE_FAILED, 500);

    const otp = generateOtp();
    await authRepository.createOtp({
      email,
      code: otp,
      type: "email_verify",
    });
    try {
      await sendOtpEmail(email, otp, "verify");
    } catch (error) {
      if (process.env.NODE_ENV === "production") {
        throw new AppError(ErrorMessages.REGISTER_EMAIL_FAILED, 500);
      }
      await authRepository.verifyUserByEmail(email);
      return {
        statusCode: 201,
        message: SuccessMessages.REGISTER_DEV_FALLBACK,
        data: { user: toAuthUserDto({ ...user, isVerified: true }) },
      };
    }

    return {
      statusCode: 201,
      message: SuccessMessages.REGISTER,
      data: { user: toAuthUserDto(user) },
    };
  },

  /**
   * Xác thực OTP
   * @param payload Payload
   * @returns Promise<{ data: null; message: string }>
   */
  async verifyOtp(payload: VerifyOtpInput) {
    const { email, otp } = payload;
    const otpRecord = assertUsableOtp(
      await authRepository.findLatestOtp(email, "email_verify"),
      otp,
    );

    await authRepository.verifyEmailWithOtp(otpRecord.id, email);
    return { message: SuccessMessages.VERIFY_OTP, data: null };
  },

  /**
   * Đăng nhập
   * @param payload Payload
   * @param userAgent User agent
   * @param ipAddress IP address
   * @returns Promise<{ data: { accessToken: string; user: AuthUserDto; refreshToken: string }; message: string }>
   */
  async login(
    payload: LoginInput,
    userAgent: string,
    ipAddress: string | undefined,
  ) {
    const { email, password } = payload;
    const user = await authRepository.findUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password)))
      throw new AppError(ErrorMessages.LOGIN_INVALID, 401);
    if (!user.isVerified) throw new AppError(ErrorMessages.EMAIL_NOT_VERIFIED, 403);
    if (!user.isActive) throw new AppError(ErrorMessages.USER_BLOCKED, 403);

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);
    const normalizedUserAgent = userAgent || "";
    const browserName = detectBrowserName(normalizedUserAgent);
    const osName = detectOsName(normalizedUserAgent);

    await authRepository.createSession({
      userId: user.id,
      refreshToken,
      userAgent: normalizedUserAgent,
      ip: ipAddress,
      browserName,
      osName,
      expiresAt: getRefreshTokenExpiryDate(),
    });

    return {
      message: SuccessMessages.LOGIN,
      data: { accessToken, user: toAuthUserDto(user), refreshToken },
    };
  },

  /**
   * Lấy thông tin người dùng
   * @param userId User ID
   * @returns Promise<{ data: AuthUserDto; message: string }>
   */
  async getMe(userId: string) {
    const user = await authRepository.findProfileById(userId);
    if (!user) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);
    return {
      message: SuccessMessages.PROFILE_RETRIEVED,
      data: toAuthUserDto(user),
    };
  },

  /**
   * Cập nhật thông tin người dùng
   * @param userId User ID
   * @param payload Payload
   * @returns Promise<{ data: AuthUserDto; message: string }>
   */
  async updateMe(userId: string, payload: UpdateProfileInput) {
    const data = payload;
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);

    const updated = await authRepository.updateUserProfile(userId, data);
    return {
      message: SuccessMessages.PROFILE_UPDATED,
      data: toAuthUserDto(updated!),
    };
  },

  /**
   * Xóa tài khoản
   * @param userId User ID
   * @returns Promise<{ data: null; message: string }>
   */
  async deleteMe(userId: string) {
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);
    await authRepository.deactivateUserAndSessions(userId);
    return { message: SuccessMessages.ACCOUNT_DEACTIVATED, data: null };
  },

  /**
   * Đăng xuất
   * @param refreshToken Refresh token
   * @returns Promise<{ data: null; message: string }>
   */
  async logout(refreshToken: string | undefined) {
    if (refreshToken) {
      await authRepository.deactivateSessionsByRefreshToken(refreshToken);
    }
    return { message: SuccessMessages.LOGOUT, data: null };
  },

  /**
   * Làm mới token
   * @param refreshToken Refresh token
   * @returns Promise<{ data: { accessToken: string }; message: string }>
   */
  async refreshToken(refreshToken: string | undefined) {
    if (!refreshToken) throw new AppError(ErrorMessages.REFRESH_REQUIRED, 401);
    const decoded = verifyRefreshToken(refreshToken);

    const session =
      await authRepository.findActiveSessionByRefreshToken(refreshToken);
    if (!session) throw new AppError(ErrorMessages.REFRESH_INVALID, 401);

    const refreshedUser = await authRepository.findUserForTokenRefresh(
      decoded.id,
    );
    if (!refreshedUser || !refreshedUser.isActive)
      throw new AppError(ErrorMessages.REFRESH_USER_INVALID, 401);

    const accessToken = generateAccessToken({
      id: refreshedUser.id,
      email: refreshedUser.email,
      role: refreshedUser.role,
    });
    await authRepository.touchSessionLastActive(session.id);
    return { message: SuccessMessages.TOKEN_REFRESHED, data: { accessToken } };
  },

  /**
   * Quên mật khẩu
   * @param payload Payload
   * @returns Promise<{ data: null; message: string }>
   */
  async forgotPassword(payload: ForgotPasswordInput) {
    const email = payload.email.trim();
    const exists = await authRepository.findUserByEmail(email);
    if (!exists) {
      throw new AppError(ErrorMessages.EMAIL_NOT_FOUND, 404);
    }

    const otp = generateOtp();
    await authRepository.createOtp({
      email,
      code: otp,
      type: "password_reset",
    });
    try {
      await sendOtpEmail(email, otp, "reset");
    } catch {
      throw new AppError(ErrorMessages.FORGOT_PASSWORD_EMAIL_FAILED, 500);
    }
    return {
      message: SuccessMessages.FORGOT_PASSWORD,
      data: null,
    };
  },

  /**
   * Đặt lại mật khẩu
   * @param payload Payload
   * @returns Promise<{ data: null; message: string }>
   */
  async resetPassword(payload: ResetPasswordInput) {
    const email = payload.email.trim();
    const { otp, password } = payload;
    const otpRecord = assertUsableOtp(
      await authRepository.findLatestOtp(email, "password_reset"),
      otp,
    );

    const user = await authRepository.userIdOnlyByEmail(email);
    if (!user) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);

    const hashedPassword = await bcrypt.hash(password, 12);
    await authRepository.applyPasswordReset(
      otpRecord.id,
      email,
      hashedPassword,
      user.id,
    );
    return { message: SuccessMessages.RESET_PASSWORD, data: null };
  },

  /**
   * Đổi mật khẩu
   * @param userId User ID
   * @param payload Payload
   * @returns Promise<{ data: null; message: string }>
   */
  async changePassword(userId: string, payload: ChangePasswordInput) {
    const { currentPassword, newPassword } = payload;
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError(ErrorMessages.USER_NOT_FOUND, 404);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) throw new AppError(ErrorMessages.PASSWORD_WRONG, 400);

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await authRepository.updateUserPassword(user.id, hashedPassword);
    return { message: SuccessMessages.CHANGE_PASSWORD, data: null };
  },

  /**
   * Lấy danh sách phiên đăng nhập
   * @param userId User ID
   * @returns Promise<{ data: SessionDto[]; message: string }>
   */
  async getSessions(userId: string) {
    const sessions = await authRepository.listActiveSessions(userId);
    return {
      message: SuccessMessages.SESSIONS_RETRIEVED,
      data: sessions.map(toSessionDto),
    };
  },

  /**
   * Hủy phiên đăng nhập
   * @param userId User ID
   * @param sessionId Session ID
   * @returns Promise<{ data: null; message: string }>
   */
  async revokeSession(userId: string, sessionId: string) {
    const session = await authRepository.findUserSession(sessionId, userId);
    if (!session) throw new AppError(ErrorMessages.SESSION_NOT_FOUND, 404);

    await authRepository.deactivateSession(sessionId);
    return { message: SuccessMessages.SESSION_REVOKED, data: null };
  },
};
