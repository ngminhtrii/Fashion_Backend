import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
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
import { ErrorVi } from "../common/constants/error-messages.vi";
import { AuthSuccessVi } from "../common/constants/success-messages.vi";

const generateOtp = (): string =>
  Math.floor(100000 + Math.random() * 900000).toString();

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
  async register(payload: RegisterInput) {
    const { name, email, password } = payload;
    const existingUser = await authRepository.findUserByEmail(email);
    if (existingUser) throw new AppError(ErrorVi.EMAIL_REGISTERED, 409);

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
          throw new AppError(ErrorVi.USER_CODE_LIMIT, 500);
        }
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          continue;
        }
        throw error;
      }
    }
    if (!user) throw new AppError(ErrorVi.USER_CODE_GENERATE_FAILED, 500);

    const otp = generateOtp();
    await authRepository.createOtp({
      email,
      code: otp,
      type: "email_verify",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });
    try {
      await sendOtpEmail(email, otp, "verify");
    } catch (error) {
      if (process.env.NODE_ENV === "production") {
        throw new AppError(ErrorVi.REGISTER_EMAIL_FAILED, 500);
      }
      await authRepository.verifyUserByEmail(email);
      return {
        statusCode: 201,
        message: AuthSuccessVi.REGISTER_DEV_FALLBACK,
        data: { user: toAuthUserDto({ ...user, isVerified: true }) },
      };
    }

    return {
      statusCode: 201,
      message: AuthSuccessVi.REGISTER,
      data: { user: toAuthUserDto(user) },
    };
  },

  async verifyOtp(payload: VerifyOtpInput) {
    const { email, otp } = payload;
    const otpRecord = await authRepository.findValidEmailVerifyOtp(email, otp);
    if (!otpRecord) throw new AppError(ErrorVi.OTP_INVALID, 400);

    await authRepository.verifyEmailWithOtp(otpRecord.id, email);
    return { message: AuthSuccessVi.VERIFY_OTP, data: null };
  },

  async login(
    payload: LoginInput,
    userAgent: string,
    ipAddress: string | undefined,
  ) {
    const { email, password } = payload;
    const user = await authRepository.findUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password)))
      throw new AppError(ErrorVi.LOGIN_INVALID, 401);
    if (!user.isVerified) throw new AppError(ErrorVi.EMAIL_NOT_VERIFIED, 403);
    if (!user.isActive) throw new AppError(ErrorVi.USER_BLOCKED, 403);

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
      message: AuthSuccessVi.LOGIN,
      data: { accessToken, user: toAuthUserDto(user), refreshToken },
    };
  },

  async getMe(userId: string) {
    const user = await authRepository.findProfileById(userId);
    if (!user) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);
    return {
      message: AuthSuccessVi.PROFILE_RETRIEVED,
      data: toAuthUserDto(user),
    };
  },

  async updateMe(userId: string, payload: UpdateProfileInput) {
    const data = payload;
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);

    const updated = await authRepository.updateUserProfile(userId, data);
    return {
      message: AuthSuccessVi.PROFILE_UPDATED,
      data: toAuthUserDto(updated),
    };
  },

  async deleteMe(userId: string) {
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);
    await authRepository.deactivateUserAndSessions(userId);
    return { message: AuthSuccessVi.ACCOUNT_DEACTIVATED, data: null };
  },

  async logout(refreshToken: string | undefined) {
    if (refreshToken) {
      await authRepository.deactivateSessionsByRefreshToken(refreshToken);
    }
    return { message: AuthSuccessVi.LOGOUT, data: null };
  },

  async refreshToken(refreshToken: string | undefined) {
    if (!refreshToken) throw new AppError(ErrorVi.REFRESH_REQUIRED, 401);
    const decoded = verifyRefreshToken(refreshToken);

    const session =
      await authRepository.findActiveSessionByRefreshToken(refreshToken);
    if (!session) throw new AppError(ErrorVi.REFRESH_INVALID, 401);

    const refreshedUser = await authRepository.findUserForTokenRefresh(
      decoded.id,
    );
    if (!refreshedUser || !refreshedUser.isActive)
      throw new AppError(ErrorVi.REFRESH_USER_INVALID, 401);

    const accessToken = generateAccessToken({
      id: refreshedUser.id,
      email: refreshedUser.email,
      role: refreshedUser.role,
    });
    await authRepository.touchSessionLastActive(session.id);
    return { message: AuthSuccessVi.TOKEN_REFRESHED, data: { accessToken } };
  },

  async forgotPassword(payload: ForgotPasswordInput) {
    const { email } = payload;
    const exists = await authRepository.findUserByEmail(email);
    if (exists) {
      const otp = generateOtp();
      await authRepository.createOtp({
        email,
        code: otp,
        type: "password_reset",
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      });
      await sendOtpEmail(email, otp, "reset");
    }
    return {
      message: AuthSuccessVi.FORGOT_PASSWORD,
      data: null,
    };
  },

  async resetPassword(payload: ResetPasswordInput) {
    const { email, otp, password } = payload;
    const otpRecord = await authRepository.findValidPasswordResetOtp(
      email,
      otp,
    );
    if (!otpRecord) throw new AppError(ErrorVi.OTP_INVALID, 400);

    const user = await authRepository.userIdOnlyByEmail(email);
    if (!user) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);

    const hashedPassword = await bcrypt.hash(password, 12);
    await authRepository.applyPasswordReset(
      otpRecord.id,
      email,
      hashedPassword,
      user.id,
    );
    return { message: AuthSuccessVi.RESET_PASSWORD, data: null };
  },

  async changePassword(userId: string, payload: ChangePasswordInput) {
    const { currentPassword, newPassword } = payload;
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError(ErrorVi.USER_NOT_FOUND, 404);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) throw new AppError(ErrorVi.PASSWORD_WRONG, 400);

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await authRepository.updateUserPassword(user.id, hashedPassword);
    return { message: AuthSuccessVi.CHANGE_PASSWORD, data: null };
  },

  async getSessions(userId: string) {
    const sessions = await authRepository.listActiveSessions(userId);
    return {
      message: AuthSuccessVi.SESSIONS_RETRIEVED,
      data: sessions.map(toSessionDto),
    };
  },

  async revokeSession(userId: string, sessionId: string) {
    const session = await authRepository.findUserSession(sessionId, userId);
    if (!session) throw new AppError(ErrorVi.SESSION_NOT_FOUND, 404);

    await authRepository.deactivateSession(sessionId);
    return { message: AuthSuccessVi.SESSION_REVOKED, data: null };
  },
};
