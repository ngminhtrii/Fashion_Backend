import prisma from "../config/database";

const USER_CODE_MAX = 99999;

export const authRepository = {
  findUserByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  findUserById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  findProfileById(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        userCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
        avatarUrl: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  createRegisteredUser(data: {
    name: string;
    email: string;
    password: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const latestUserWithCode = await tx.user.findFirst({
        where: { userCode: { not: null } },
        select: { userCode: true },
        orderBy: { userCode: "desc" },
      });
      const nextUserCode = (latestUserWithCode?.userCode ?? 0) + 1;
      if (nextUserCode > USER_CODE_MAX) {
        throw new Error("USER_CODE_LIMIT_REACHED");
      }

      return tx.user.create({
        data: { ...data, userCode: nextUserCode },
        select: {
          id: true,
          userCode: true,
          name: true,
          email: true,
          role: true,
          avatarUrl: true,
        },
      });
    });
  },

  createOtp(data: {
    email: string;
    code: string;
    type: "email_verify" | "password_reset";
    expiresAt: Date;
  }) {
    return prisma.otp.create({ data });
  },

  findValidEmailVerifyOtp(email: string, code: string) {
    return prisma.otp.findFirst({
      where: {
        email,
        code,
        type: "email_verify",
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  verifyEmailWithOtp(otpId: string, email: string) {
    return prisma.$transaction([
      prisma.otp.update({ where: { id: otpId }, data: { isUsed: true } }),
      prisma.user.update({ where: { email }, data: { isVerified: true } }),
    ]);
  },

  verifyUserByEmail(email: string) {
    return prisma.user.update({
      where: { email },
      data: { isVerified: true },
    });
  },

  createSession(data: {
    userId: string;
    refreshToken: string;
    userAgent: string;
    ip: string | undefined;
    browserName?: string;
    osName?: string;
    expiresAt: Date;
  }) {
    return prisma.session.create({ data });
  },

  deactivateSessionsByRefreshToken(refreshToken: string) {
    return prisma.session.updateMany({
      where: { refreshToken },
      data: { isActive: false },
    });
  },

  findActiveSessionByRefreshToken(refreshToken: string) {
    return prisma.session.findFirst({
      where: { refreshToken, isActive: true, expiresAt: { gt: new Date() } },
    });
  },

  findUserForTokenRefresh(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, role: true, isActive: true },
    });
  },

  touchSessionLastActive(sessionId: string) {
    return prisma.session.update({
      where: { id: sessionId },
      data: { lastActive: new Date() },
    });
  },

  findValidPasswordResetOtp(email: string, code: string) {
    return prisma.otp.findFirst({
      where: {
        email,
        code,
        type: "password_reset",
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  userIdOnlyByEmail(email: string) {
    return prisma.user.findUnique({ where: { email }, select: { id: true } });
  },

  applyPasswordReset(
    otpId: string,
    email: string,
    hashedPassword: string,
    userId: string,
  ) {
    return prisma.$transaction([
      prisma.otp.update({ where: { id: otpId }, data: { isUsed: true } }),
      prisma.user.update({
        where: { email },
        data: { password: hashedPassword },
      }),
      prisma.session.updateMany({
        where: { userId },
        data: { isActive: false },
      }),
    ]);
  },

  updateUserPassword(userId: string, hashedPassword: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  },

  updateUserProfile(
    userId: string,
    data: {
      name?: string;
      phone?: string | null;
      avatarUrl?: string | null;
    },
  ) {
    return prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        userCode: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isVerified: true,
        avatarUrl: true,
        isActive: true,
      },
    });
  },

  deactivateUserAndSessions(userId: string) {
    return prisma.$transaction([
      prisma.user.update({
        where: { id: userId },
        data: {
          isActive: false,
          blockedAt: new Date(),
        },
      }),
      prisma.session.updateMany({
        where: { userId },
        data: { isActive: false },
      }),
    ]);
  },

  listActiveSessions(userId: string) {
    return prisma.session.findMany({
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
      orderBy: { lastActive: "desc" },
    });
  },

  findUserSession(sessionId: string, userId: string) {
    return prisma.session.findFirst({ where: { id: sessionId, userId } });
  },

  deactivateSession(sessionId: string) {
    return prisma.session.update({
      where: { id: sessionId },
      data: { isActive: false },
    });
  },
};
