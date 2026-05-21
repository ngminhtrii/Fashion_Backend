type AdminUserRow = {
  id: string;
  userCode: number | null;
  name: string;
  email: string;
  phone: string | null;
  role: string;
  isActive: boolean;
  isVerified: boolean;
  blockedAt: Date | null;
  avatarUrl: string | null;
};

export const toAdminUserDto = (user: AdminUserRow) => ({
  id: user.id,
  user_code: user.userCode,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  is_active: user.isActive,
  is_verified: user.isVerified,
  blocked_at: user.blockedAt,
  avatar_url: user.avatarUrl,
  user_code_display: user.userCode
    ? String(user.userCode).padStart(5, "0")
    : null,
  user_id: user.userCode
    ? `USR${String(user.userCode).padStart(5, "0")}`
    : null,
});

type AdminSessionRow = {
  id: string;
  userId: string;
  userAgent: string | null;
  ip: string | null;
  browserName: string | null;
  createdAt: Date;
};

export const toAdminSessionDto = (session: AdminSessionRow) => ({
  session_id: session.id,
  user: session.userId,
  user_agent: session.userAgent || "Unknown",
  ip: session.ip || "Unknown",
  created_at: session.createdAt,
  device: {
    browser: {
      name: session.browserName || "Unknown",
    },
  },
});
