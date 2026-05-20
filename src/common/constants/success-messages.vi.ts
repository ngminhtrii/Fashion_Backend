/**
 * Thông báo thành công API (auth)
 */
export const AuthSuccessVi = {
  REGISTER_DEV_FALLBACK: "Đăng ký thành công.",
  REGISTER: "Đăng ký thành công. Vui lòng kiểm tra email để nhận mã OTP.",
  VERIFY_OTP: "Xác minh email thành công",
  LOGIN: "Đăng nhập thành công",
  PROFILE_RETRIEVED: "Lấy thông tin hồ sơ thành công",
  PROFILE_UPDATED: "Cập nhật hồ sơ thành công",
  ACCOUNT_DEACTIVATED: "Vô hiệu hóa tài khoản thành công",
  LOGOUT: "Đăng xuất thành công",
  TOKEN_REFRESHED: "Làm mới token thành công",
  FORGOT_PASSWORD: "Mã OTP đặt lại mật khẩu đã được gửi đến email",
  RESET_PASSWORD: "Đặt lại mật khẩu thành công",
  CHANGE_PASSWORD: "Đổi mật khẩu thành công",
  SESSIONS_RETRIEVED: "Lấy danh sách phiên đăng nhập thành công",
  SESSION_REVOKED: "Đã hủy phiên đăng nhập thành công",
} as const;
