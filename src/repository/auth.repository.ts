import type { PoolClient } from "pg";
import { selectOne, selectList, execute, withTransaction } from "../config/sql-mapper";
import type {
  UserEntity,
  OtpEntity,
  SessionEntity,
} from "../types/entities";

const USER_CODE_MAX = 99999;

export const authRepository = {
  findUserByEmail(email: string) {
    return selectOne<UserEntity>("AuthMapper", "findUserByEmail", { email });
  },

  findUserById(id: string) {
    return selectOne<UserEntity>("AuthMapper", "findUserById", { id });
  },

  findProfileById(id: string) {
    return selectOne<Pick<UserEntity, "id" | "userCode" | "name" | "email" | "phone" | "role" | "isVerified" | "avatarUrl" | "isActive" | "createdAt" | "updatedAt">>(
      "AuthMapper", "findProfileById", { id }
    );
  },

  async createRegisteredUser(data: { name: string; email: string; password: string }) {
    return withTransaction(async (client: PoolClient) => {
      const latest = await selectOne<{ userCode: number | null }>(
        "AuthMapper", "findLatestUserCode", {}, client
      );
      const nextUserCode = (latest?.userCode ?? 0) + 1;
      if (nextUserCode > USER_CODE_MAX) {
        throw new Error("USER_CODE_LIMIT_REACHED");
      }
      const user = await selectOne<Pick<UserEntity, "id" | "userCode" | "name" | "email" | "role" | "avatarUrl">>(
        "AuthMapper", "createUser",
        { name: data.name, email: data.email, password: data.password, userCode: nextUserCode },
        client
      );
      if (!user) throw new Error("USER_CREATION_FAILED");
      return user;
    });
  },

  async createBootstrapAdmin(data: { name: string; email: string; password: string }) {
    return withTransaction(async (client: PoolClient) => {
      const latest = await selectOne<{ userCode: number | null }>(
        "AuthMapper", "findLatestUserCode", {}, client
      );
      const nextUserCode = (latest?.userCode ?? 0) + 1;
      if (nextUserCode > USER_CODE_MAX) {
        throw new Error("USER_CODE_LIMIT_REACHED");
      }
      const user = await selectOne<Pick<UserEntity, "id" | "email" | "role">>(
        "AuthMapper", "createBootstrapAdmin",
        {
          name: data.name,
          email: data.email,
          password: data.password,
          userCode: nextUserCode,
        },
        client
      );
      if (!user) throw new Error("USER_CREATION_FAILED");
      return user;
    });
  },

  createOtp(data: { email: string; code: string; type: string }) {
    return selectOne<OtpEntity>("AuthMapper", "createOtp", data);
  },

  findLatestOtp(email: string, type: string) {
    return selectOne<OtpEntity & { isExpired: boolean }>(
      "AuthMapper",
      "findLatestOtpByEmailAndType",
      { email, type },
    );
  },

  findValidEmailVerifyOtp(email: string, code: string) {
    return selectOne<OtpEntity>("AuthMapper", "findValidEmailVerifyOtp", { email, code });
  },

  async verifyEmailWithOtp(otpId: string, email: string) {
    await execute("AuthMapper", "markOtpUsed", { otpId });
    await execute("AuthMapper", "verifyUserByEmail", { email });
  },

  verifyUserByEmail(email: string) {
    return execute("AuthMapper", "verifyUserByEmail", { email });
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
    return selectOne<SessionEntity>("AuthMapper", "createSession", {
      userId: data.userId,
      refreshToken: data.refreshToken,
      userAgent: data.userAgent ?? null,
      ip: data.ip ?? null,
      browserName: data.browserName ?? null,
      osName: data.osName ?? null,
      expiresAt: data.expiresAt,
    });
  },

  deactivateSessionsByRefreshToken(refreshToken: string) {
    return execute("AuthMapper", "deactivateSessionsByRefreshToken", { refreshToken });
  },

  findActiveSessionByRefreshToken(refreshToken: string) {
    return selectOne<SessionEntity>("AuthMapper", "findActiveSessionByRefreshToken", { refreshToken });
  },

  findUserForTokenRefresh(id: string) {
    return selectOne<Pick<UserEntity, "id" | "email" | "role" | "isActive">>(
      "AuthMapper", "findUserForTokenRefresh", { id }
    );
  },

  touchSessionLastActive(sessionId: string) {
    return execute("AuthMapper", "touchSessionLastActive", { sessionId });
  },

  findValidPasswordResetOtp(email: string, code: string) {
    return selectOne<OtpEntity>("AuthMapper", "findValidPasswordResetOtp", { email, code });
  },

  userIdOnlyByEmail(email: string) {
    return selectOne<{ id: string }>("AuthMapper", "findUserIdByEmail", { email });
  },

  async applyPasswordReset(otpId: string, email: string, hashedPassword: string, userId: string) {
    await execute("AuthMapper", "markOtpUsed", { otpId });
    await execute("AuthMapper", "updateUserPassword", { userId, hashedPassword });
    await execute("AuthMapper", "deactivateSessionsByUserId", { userId });
  },

  updateUserPassword(userId: string, hashedPassword: string) {
    return execute("AuthMapper", "updateUserPassword", { userId, hashedPassword });
  },

  updateUserProfile(userId: string, data: { name?: string; phone?: string | null; avatarUrl?: string | null }) {
    return selectOne<UserEntity>(
      "AuthMapper", "updateUserProfile",
      { userId, name: data.name ?? null, phone: data.phone ?? null, avatarUrl: data.avatarUrl ?? null }
    );
  },

  async deactivateUserAndSessions(userId: string) {
    await execute("AuthMapper", "deactivateUser", { userId });
    await execute("AuthMapper", "deactivateSessionsByUserId", { userId });
  },

  listActiveSessions(userId: string) {
    return selectList<Pick<SessionEntity, "id" | "userAgent" | "ip" | "browserName" | "osName" | "lastActive" | "createdAt" | "expiresAt">>(
      "AuthMapper", "listActiveSessions", { userId }
    );
  },

  findUserSession(sessionId: string, userId: string) {
    return selectOne<SessionEntity>("AuthMapper", "findUserSession", { sessionId, userId });
  },

  deactivateSession(sessionId: string) {
    return execute("AuthMapper", "deactivateSession", { sessionId });
  },
};
