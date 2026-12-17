import bcrypt from "bcryptjs";
import { env } from "../config/env";
import { authRepository } from "../repository/auth.repository";
import { userRepository } from "../repository/user.repository";

/**
 * Tạo tài khoản quản trị từ ADMIN_EMAIL / ADMIN_PASSWORD nếu chưa có.
 * Email đã tồn tại thì nâng lên admin và xác thực, không ghi đè mật khẩu.
 */
export async function ensureBootstrapAdmin(): Promise<void> {
  const email = env.adminEmail;
  const password = env.adminPassword;
  if (!email || !password.trim()) {
    console.log("Bootstrap admin skipped: ADMIN_EMAIL or ADMIN_PASSWORD is empty");
    return;
  }
  if (password.length < 8) {
    console.error("Bootstrap admin skipped: ADMIN_PASSWORD must be at least 8 characters");
    return;
  }

  const existing = await authRepository.findUserByEmail(email);
  if (existing) {
    if (existing.role !== "admin") {
      await userRepository.updateUserRole(existing.id, "admin");
      await userRepository.logoutUserSessions(existing.id);
      console.log(`Bootstrap admin: promoted existing account ${email} to admin`);
    } else {
      console.log(`Bootstrap admin already exists: ${email}`);
    }
    if (!existing.isVerified) {
      await authRepository.verifyUserByEmail(email);
    }
    return;
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  await authRepository.createBootstrapAdmin({
    name: env.adminName,
    email,
    password: hashedPassword,
  });
  console.log(`Bootstrap admin created: ${email}`);
}
