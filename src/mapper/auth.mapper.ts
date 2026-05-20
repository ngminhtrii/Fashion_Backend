import type { UserRole } from "../common/constants/auth.constants";

interface UserEntity {
  id: string;
  userCode?: number | null;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
  isVerified?: boolean;
  isActive?: boolean;
  avatarUrl: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

interface SessionEntity {
  id: string;
  userAgent: string | null;
  ip: string | null;
  browserName: string | null;
  osName: string | null;
  lastActive: Date;
  createdAt: Date;
  expiresAt: Date;
}

export const toAuthUserDto = (user: UserEntity) => ({
  id: user.id,
  userCode: user.userCode,
  userCodeDisplay: user.userCode ? String(user.userCode).padStart(5, '0') : null,
  userId: user.userCode ? `USR${String(user.userCode).padStart(5, '0')}` : null,
  name: user.name,
  email: user.email,
  phone: user.phone ?? null,
  role: user.role,
  isVerified: user.isVerified ?? false,
  isActive: user.isActive ?? true,
  avatarUrl: user.avatarUrl,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const toSessionDto = (session: SessionEntity) => ({
  id: session.id,
  userAgent: session.userAgent,
  ip: session.ip,
  browserName: session.browserName,
  osName: session.osName,
  lastActive: session.lastActive,
  createdAt: session.createdAt,
  expiresAt: session.expiresAt,
});
