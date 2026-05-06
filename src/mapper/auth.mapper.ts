interface UserEntity {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl: string | null;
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
  name: user.name,
  email: user.email,
  role: user.role,
  avatarUrl: user.avatarUrl,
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
