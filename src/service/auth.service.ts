import bcrypt from "bcryptjs";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  generateAccessToken,
  generateRefreshToken,
  getRefreshTokenExpiryDate,
  verifyRefreshToken,
} from "../common/utils/jwt";
import { sendOtpEmail } from "../config/mail";
import { AppError } from "../exceptions/app-error";
import { toAuthUserDto, toSessionDto } from "../mapper/auth.mapper";
import { authRepository } from "../repository/auth.repository";

const generateOtp = (): string =>
  Math.floor(100000 + Math.random() * 900000).toString();

const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(100),
});

const verifyOtpSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().trim().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z
  .object({
    email: z.string().email(),
    otp: z.string().length(6),
    password: z.string().min(8).max(100),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).max(100),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const updateProfileSchema = z
  .object({
    name: z.string().min(2).max(100).optional(),
    phone: z.string().min(8).max(20).optional().nullable(),
    avatarUrl: z.string().url().optional().nullable(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "At least one field is required",
  });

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
  async register(payload: unknown) {
    const { name, email, password } = registerSchema.parse(payload);
    const existingUser = await authRepository.findUserByEmail(email);
    if (existingUser) throw new AppError("Email already registered", 409);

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
          throw new AppError("User code limit reached (max 99999)", 500);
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
    if (!user)
      throw new AppError(
        "Could not generate user code. Please try again.",
        500,
      );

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
        throw new AppError(
          "Registration failed because verification email could not be sent",
          500,
        );
      }

      // In development we allow progress even when SMTP is not configured.
      await authRepository.verifyUserByEmail(email);
      return {
        statusCode: 201,
        message:
          "Registration successful (development fallback: email service unavailable, account auto-verified).",
        data: { user: toAuthUserDto({ ...user, isVerified: true }) },
      };
    }

    return {
      statusCode: 201,
      message: "Registration successful. Please check your email for OTP.",
      data: { user: toAuthUserDto(user) },
    };
  },

  async verifyOtp(payload: unknown) {
    const { email, otp } = verifyOtpSchema.parse(payload);
    const otpRecord = await authRepository.findValidEmailVerifyOtp(email, otp);
    if (!otpRecord) throw new AppError("Invalid or expired OTP", 400);

    await authRepository.verifyEmailWithOtp(otpRecord.id, email);
    return { message: "Email verified successfully", data: null };
  },

  async login(
    payload: unknown,
    userAgent: string,
    ipAddress: string | undefined,
  ) {
    const { email, password } = loginSchema.parse(payload);
    const user = await authRepository.findUserByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password)))
      throw new AppError("Invalid email or password", 401);
    if (!user.isVerified)
      throw new AppError("Please verify your email first", 403);
    if (!user.isActive)
      throw new AppError("Your account has been blocked", 403);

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
      message: "Login successful",
      data: { accessToken, user: toAuthUserDto(user), refreshToken },
    };
  },

  async getMe(userId: string) {
    const user = await authRepository.findProfileById(userId);
    if (!user) throw new AppError("User not found", 404);
    return { message: "Profile retrieved", data: toAuthUserDto(user) };
  },

  async updateMe(userId: string, payload: unknown) {
    const data = updateProfileSchema.parse(payload);
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError("User not found", 404);

    const updated = await authRepository.updateUserProfile(userId, data);
    return {
      message: "Profile updated successfully",
      data: toAuthUserDto(updated),
    };
  },

  async deleteMe(userId: string) {
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError("User not found", 404);
    await authRepository.deactivateUserAndSessions(userId);
    return { message: "Account deactivated successfully", data: null };
  },

  async logout(refreshToken: string | undefined) {
    if (refreshToken) {
      await authRepository.deactivateSessionsByRefreshToken(refreshToken);
    }
    return { message: "Logged out successfully", data: null };
  },

  async refreshToken(refreshToken: string | undefined) {
    if (!refreshToken) throw new AppError("Refresh token required", 401);
    const decoded = verifyRefreshToken(refreshToken);

    const session =
      await authRepository.findActiveSessionByRefreshToken(refreshToken);
    if (!session) throw new AppError("Invalid or expired refresh token", 401);

    const refreshedUser = await authRepository.findUserForTokenRefresh(
      decoded.id,
    );
    if (!refreshedUser || !refreshedUser.isActive)
      throw new AppError("User not found or blocked", 401);

    const accessToken = generateAccessToken({
      id: refreshedUser.id,
      email: refreshedUser.email,
      role: refreshedUser.role,
    });
    await authRepository.touchSessionLastActive(session.id);
    return { message: "Token refreshed", data: { accessToken } };
  },

  async forgotPassword(payload: unknown) {
    const { email } = forgotPasswordSchema.parse(payload);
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
      message: "If that email exists, a reset OTP has been sent",
      data: null,
    };
  },

  async resetPassword(payload: unknown) {
    const { email, otp, password } = resetPasswordSchema.parse(payload);
    const otpRecord = await authRepository.findValidPasswordResetOtp(
      email,
      otp,
    );
    if (!otpRecord) throw new AppError("Invalid or expired OTP", 400);

    const user = await authRepository.userIdOnlyByEmail(email);
    if (!user) throw new AppError("User not found", 404);

    const hashedPassword = await bcrypt.hash(password, 12);
    await authRepository.applyPasswordReset(
      otpRecord.id,
      email,
      hashedPassword,
      user.id,
    );
    return { message: "Password reset successfully", data: null };
  },

  async changePassword(userId: string, payload: unknown) {
    const { currentPassword, newPassword } =
      changePasswordSchema.parse(payload);
    const user = await authRepository.findUserById(userId);
    if (!user) throw new AppError("User not found", 404);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) throw new AppError("Current password is incorrect", 400);

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await authRepository.updateUserPassword(user.id, hashedPassword);
    return { message: "Password changed successfully", data: null };
  },

  async getSessions(userId: string) {
    const sessions = await authRepository.listActiveSessions(userId);
    return { message: "Sessions retrieved", data: sessions.map(toSessionDto) };
  },

  async revokeSession(userId: string, sessionId: string) {
    const session = await authRepository.findUserSession(sessionId, userId);
    if (!session) throw new AppError("Session not found", 404);

    await authRepository.deactivateSession(sessionId);
    return { message: "Session revoked", data: null };
  },
};
