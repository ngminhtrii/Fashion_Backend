/**
 * Thông báo thành công API
 */
export const SuccessVi = {
  LIST_RETRIEVED: "Lấy danh sách thành công",

  BRAND_RETRIEVED: "Lấy thông tin thương hiệu thành công",
  BRAND_CREATED: "Tạo thương hiệu thành công",
  BRAND_UPDATED: "Cập nhật thương hiệu thành công",
  BRAND_LOGO_REMOVED: "Xóa logo thương hiệu thành công",
  BRAND_DELETED: "Xóa thương hiệu thành công",
  BRAND_RESTORED: "Khôi phục thương hiệu thành công",
  BRAND_ACTIVATED: "Kích hoạt thương hiệu thành công",
  BRAND_DEACTIVATED: "Vô hiệu hóa thương hiệu thành công",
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

  BANNER_IMAGE_UPLOADED: "Tải ảnh banner thành công",

  CART_RETRIEVED: "Lấy giỏ hàng thành công",
  CART_ITEM_ADDED: "Thêm vào giỏ hàng thành công",
  CART_UPDATED: "Cập nhật giỏ hàng thành công",
  CART_ITEM_REMOVED: "Xóa sản phẩm khỏi giỏ thành công",
  CART_CLEARED: "Đã xóa toàn bộ giỏ hàng",
  CART_ITEM_SELECTION_UPDATED: "Cập nhật chọn sản phẩm thành công",
  CART_ALL_ITEMS_SELECTED: "Đã chọn tất cả sản phẩm",
  CART_ALL_ITEMS_DESELECTED: "Đã bỏ chọn tất cả sản phẩm",
  CART_ORDER_PREVIEW: "Xem trước đơn hàng thành công",

  COUPON_RETRIEVED: "Lấy thông tin mã giảm giá thành công",
  COUPON_CREATED: "Tạo mã giảm giá thành công",
  COUPON_UPDATED: "Cập nhật mã giảm giá thành công",
  COUPON_ARCHIVED: "Đã lưu trữ mã giảm giá",
  COUPON_COLLECTED: "Lưu mã giảm giá thành công",
  COUPON_VALID: "Mã giảm giá hợp lệ",

  AI_RECOMMENDATIONS_GENERATED: "Tạo gợi ý sản phẩm thành công",
  AI_CHAT_SESSION_CREATED: "Tạo phiên chat thành công",
  AI_CHAT_REPLY_GENERATED: "Tạo phản hồi thành công",
  AI_CHAT_HISTORY_RETRIEVED: "Lấy lịch sử chat thành công",
} as const;
