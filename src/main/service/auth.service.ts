import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '../config/database';
import {
  generateAccessToken,
  generateRefreshToken,
  getRefreshTokenExpiryDate,
  verifyRefreshToken,
} from '../util/jwt';
import { sendOtpEmail } from '../config/email';
import { AppError } from '../exception/app-error';
import { toAuthUserDto, toSessionDto } from '../mapper/auth.mapper';

const generateOtp = (): string => Math.floor(100000 + Math.random() * 900000).toString();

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
  email: z.string().email(),
  password: z.string().min(1),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
  password: z.string().min(8).max(100),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(100),
  confirmPassword: z.string(),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

export const authService = {
  async register(payload: unknown) {
    const { name, email, password } = registerSchema.parse(payload);
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) throw new AppError('Email already registered', 409);

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, password: hashedPassword },
      select: { id: true, name: true, email: true, role: true, avatarUrl: true },
    });

    const otp = generateOtp();
    await prisma.otp.create({
      data: { email, code: otp, type: 'EMAIL_VERIFY', expiresAt: new Date(Date.now() + 15 * 60 * 1000) },
    });
    await sendOtpEmail(email, otp, 'verify');

    return { statusCode: 201, message: 'Registration successful. Please check your email for OTP.', data: { user: toAuthUserDto(user) } };
  },

  async verifyOtp(payload: unknown) {
    const { email, otp } = verifyOtpSchema.parse(payload);
    const otpRecord = await prisma.otp.findFirst({
      where: { email, code: otp, type: 'EMAIL_VERIFY', isUsed: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!otpRecord) throw new AppError('Invalid or expired OTP', 400);

    await prisma.$transaction([
      prisma.otp.update({ where: { id: otpRecord.id }, data: { isUsed: true } }),
      prisma.user.update({ where: { email }, data: { isVerified: true } }),
    ]);
    return { message: 'Email verified successfully', data: null };
  },

  async login(payload: unknown, userAgent: string, ipAddress: string | undefined) {
    const { email, password } = loginSchema.parse(payload);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await bcrypt.compare(password, user.password))) throw new AppError('Invalid email or password', 401);
    if (!user.isVerified) throw new AppError('Please verify your email first', 403);
    if (!user.isActive) throw new AppError('Your account has been blocked', 403);

    const tokenPayload = { id: user.id, email: user.email, role: user.role };
    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    await prisma.session.create({
      data: {
        userId: user.id,
        refreshToken,
        userAgent,
        ip: ipAddress,
        expiresAt: getRefreshTokenExpiryDate(),
      },
    });

    return { message: 'Login successful', data: { accessToken, user: toAuthUserDto(user), refreshToken } };
  },

  async logout(refreshToken: string | undefined) {
    if (refreshToken) {
      await prisma.session.updateMany({ where: { refreshToken }, data: { isActive: false } });
    }
    return { message: 'Logged out successfully', data: null };
  },

  async refreshToken(refreshToken: string | undefined) {
    if (!refreshToken) throw new AppError('Refresh token required', 401);
    const decoded = verifyRefreshToken(refreshToken);

    const session = await prisma.session.findFirst({
      where: { refreshToken, isActive: true, expiresAt: { gt: new Date() } },
    });
    if (!session) throw new AppError('Invalid or expired refresh token', 401);

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, isActive: true },
    });
    if (!user || !user.isActive) throw new AppError('User not found or blocked', 401);

    const accessToken = generateAccessToken({ id: user.id, email: user.email, role: user.role });
    await prisma.session.update({ where: { id: session.id }, data: { lastActive: new Date() } });
    return { message: 'Token refreshed', data: { accessToken } };
  },

  async forgotPassword(payload: unknown) {
    const { email } = forgotPasswordSchema.parse(payload);
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const otp = generateOtp();
      await prisma.otp.create({
        data: { email, code: otp, type: 'PASSWORD_RESET', expiresAt: new Date(Date.now() + 15 * 60 * 1000) },
      });
      await sendOtpEmail(email, otp, 'reset');
    }
    return { message: 'If that email exists, a reset OTP has been sent', data: null };
  },

  async resetPassword(payload: unknown) {
    const { email, otp, password } = resetPasswordSchema.parse(payload);
    const otpRecord = await prisma.otp.findFirst({
      where: { email, code: otp, type: 'PASSWORD_RESET', isUsed: false, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: 'desc' },
    });
    if (!otpRecord) throw new AppError('Invalid or expired OTP', 400);

    const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) throw new AppError('User not found', 404);

    const hashedPassword = await bcrypt.hash(password, 12);
    await prisma.$transaction([
      prisma.otp.update({ where: { id: otpRecord.id }, data: { isUsed: true } }),
      prisma.user.update({ where: { email }, data: { password: hashedPassword } }),
      prisma.session.updateMany({ where: { userId: user.id }, data: { isActive: false } }),
    ]);
    return { message: 'Password reset successfully', data: null };
  },

  async changePassword(userId: string, payload: unknown) {
    const { currentPassword, newPassword } = changePasswordSchema.parse(payload);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError('User not found', 404);

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) throw new AppError('Current password is incorrect', 400);

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: user.id }, data: { password: hashedPassword } });
    return { message: 'Password changed successfully', data: null };
  },

  async getSessions(userId: string) {
    const sessions = await prisma.session.findMany({
      where: { userId, isActive: true },
      select: {
        id: true,
        userAgent: true,
        ip: true,
        browserName: true,
        osName: true,
        lastActive: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { lastActive: 'desc' },
    });
    return { message: 'Sessions retrieved', data: sessions.map(toSessionDto) };
  },

  async revokeSession(userId: string, sessionId: string) {
    const session = await prisma.session.findFirst({ where: { id: sessionId, userId } });
    if (!session) throw new AppError('Session not found', 404);

    await prisma.session.update({ where: { id: sessionId }, data: { isActive: false } });
    return { message: 'Session revoked', data: null };
  },
};
