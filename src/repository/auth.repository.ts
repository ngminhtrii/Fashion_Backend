import prisma from "../config/database";

const USER_CODE_MAX = 99999;

export const authRepository = {
  /**
   * Tìm người dùng theo email
   * @param email Email
   * @returns Người dùng theo email
   */
  findUserByEmail(email: string) {
    return prisma.user.findUnique({ where: { email } });
  },

  /**
   * Tìm người dùng theo ID
   * @param id ID
   * @returns Người dùng theo ID
   */
  findUserById(id: string) {
    return prisma.user.findUnique({ where: { id } });
  },

  /**
   * Tìm thông tin người dùng theo ID
   * @param id ID
   * @returns Thông tin người dùng theo ID
   */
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

  /**
   * Tạo người dùng đã đăng ký
   * @param data Thông tin người dùng
   * @returns Người dùng đã đăng ký
   */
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

  /**
   * Tạo OTP
   * @param data Thông tin OTP
   * @returns OTP
   */
  createOtp(data: {
    email: string;
    code: string;
    type: "email_verify" | "password_reset";
    expiresAt: Date;
  }) {
    return prisma.otp.create({ data });
  },

  /**
   * Tìm OTP hợp lệ để xác thực email
   * @param email Email
   * @param code Mã OTP
   * @returns OTP hợp lệ để xác thực email
   */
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

  /**
   * Xác thực email với OTP
   * @param otpId ID OTP
   * @param email Email
   * @returns Xác thực email với OTP
   */
  verifyEmailWithOtp(otpId: string, email: string) {
    return prisma.$transaction([
      prisma.otp.update({ where: { id: otpId }, data: { isUsed: true } }),
      prisma.user.update({ where: { email }, data: { isVerified: true } }),
    ]);
  },

  /**
   * Xác thực email với OTP
   * @param email Email
   * @returns Xác thực email với OTP
   */
  verifyUserByEmail(email: string) {
    return prisma.user.update({
      where: { email },
      data: { isVerified: true },
    });
  },

  /**
   * Tạo session
   * @param data Thông tin session
   * @returns Session
   */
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

  /**
   * Hủy session bằng refresh token
   * @param refreshToken Refresh token
   * @returns Session đã hủy
   */
  deactivateSessionsByRefreshToken(refreshToken: string) {
    return prisma.session.updateMany({
      where: { refreshToken },
      data: { isActive: false },
    });
  },

  /**
   * Tìm session hoạt động bằng refresh token
   * @param refreshToken Refresh token
   * @returns Session hoạt động bằng refresh token
   */
  findActiveSessionByRefreshToken(refreshToken: string) {
    return prisma.session.findFirst({
      where: { refreshToken, isActive: true, expiresAt: { gt: new Date() } },
    });
  },

  /**
   * Tìm người dùng cho token refresh
   * @param id ID
   * @returns Người dùng cho token refresh
   */
  findUserForTokenRefresh(id: string) {
    return prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, role: true, isActive: true },
    });
  },

  /**
   * Cập nhật thời gian hoạt động của session
   * @param sessionId ID session
   * @returns Session đã cập nhật thời gian hoạt động
   */
  touchSessionLastActive(sessionId: string) {
    return prisma.session.update({
      where: { id: sessionId },
      data: { lastActive: new Date() },
    });
  },

  /**
   * Tìm OTP hợp lệ để đặt lại mật khẩu
   * @param email Email
   * @param code Mã OTP
   * @returns OTP hợp lệ để đặt lại mật khẩu
   */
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

  /**
   * Tìm ID người dùng theo email
   * @param email Email
   * @returns ID người dùng theo email
   */
  userIdOnlyByEmail(email: string) {
    return prisma.user.findUnique({ where: { email }, select: { id: true } });
  },

  /**
   * Áp dụng đặt lại mật khẩu
   * @param otpId ID OTP
   * @param email Email
   * @param hashedPassword Mật khẩu đã băm
   * @param userId ID người dùng
   * @returns Áp dụng đặt lại mật khẩu
   */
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

  /**
   * Cập nhật mật khẩu người dùng
   * @param userId ID người dùng
   * @param hashedPassword Mật khẩu đã băm
   * @returns Mật khẩu người dùng đã cập nhật
   */
  updateUserPassword(userId: string, hashedPassword: string) {
    return prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
  },

  /**
   * Cập nhật thông tin người dùng
   * @param userId ID người dùng
   * @param data Thông tin người dùng
   * @returns Thông tin người dùng đã cập nhật
   */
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

  /**
   * Hủy tài khoản và session
   * @param userId ID người dùng
   * @returns Tài khoản và session đã hủy
   */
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

  /**
   * Lấy danh sách session hoạt động
   * @param userId ID người dùng
   * @returns Danh sách session hoạt động
   */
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

  /**
   * Tìm session của người dùng
   * @param sessionId ID session
   * @param userId ID người dùng
   * @returns Session của người dùng
   */
  findUserSession(sessionId: string, userId: string) {
    return prisma.session.findFirst({ where: { id: sessionId, userId } });
  },

  /**
   * Hủy session
   * @param sessionId ID session
   * @returns Session đã hủy
   */
  deactivateSession(sessionId: string) {
    return prisma.session.update({
      where: { id: sessionId },
      data: { isActive: false },
    });
  },
};
