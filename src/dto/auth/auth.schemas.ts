import { z } from "zod";

const emailField = z
  .string({ required_error: "Email là bắt buộc" })
  .email("Email không hợp lệ");

const passwordField = z
  .string({ required_error: "Mật khẩu là bắt buộc" })
  .min(8, "Mật khẩu phải có ít nhất 8 ký tự")
  .max(100, "Mật khẩu tối đa 100 ký tự");

/**
 * Schema đăng ký tài khoản mới
 */
export const registerSchema = z.object({
  name: z
    .string({ required_error: "Họ tên là bắt buộc" })
    .min(2, "Họ tên phải có ít nhất 2 ký tự")
    .max(100, "Họ tên tối đa 100 ký tự"),
  email: emailField,
  password: passwordField,
});

/**
 * Schema xác thực OTP email
 */
export const verifyOtpSchema = z.object({
  email: emailField,
  otp: z
    .string({ required_error: "Mã OTP là bắt buộc" })
    .length(6, "Mã OTP phải có đúng 6 chữ số"),
});

/**
 * Schema đăng nhập
 */
export const loginSchema = z.object({
  email: z
    .string({ required_error: "Email là bắt buộc" })
    .trim()
    .email("Email không hợp lệ"),
  password: z
    .string({ required_error: "Mật khẩu là bắt buộc" })
    .trim()
    .min(1, "Mật khẩu là bắt buộc"),
});

/**
 * Schema yêu cầu quên mật khẩu
 */
export const forgotPasswordSchema = z.object({
  email: emailField,
});

/**
 * Schema đặt lại mật khẩu bằng OTP
 */
export const resetPasswordSchema = z
  .object({
    email: emailField,
    otp: z
      .string({ required_error: "Mã OTP là bắt buộc" })
      .length(6, "Mã OTP phải có đúng 6 chữ số"),
    password: passwordField,
    confirmPassword: z.string({ required_error: "Xác nhận mật khẩu là bắt buộc" }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

/**
 * Schema đổi mật khẩu khi đã đăng nhập
 */
export const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: "Mật khẩu hiện tại là bắt buộc" })
      .min(1, "Mật khẩu hiện tại là bắt buộc"),
    newPassword: passwordField,
    confirmPassword: z.string({ required_error: "Xác nhận mật khẩu là bắt buộc" }),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Mật khẩu xác nhận không khớp",
    path: ["confirmPassword"],
  });

/**
 * Schema cập nhật hồ sơ người dùng
 */
export const updateProfileSchema = z
  .object({
    name: z
      .string()
      .min(2, "Họ tên phải có ít nhất 2 ký tự")
      .max(100, "Họ tên tối đa 100 ký tự")
      .optional(),
    phone: z
      .string()
      .min(8, "Số điện thoại phải có ít nhất 8 ký tự")
      .max(20, "Số điện thoại tối đa 20 ký tự")
      .optional()
      .nullable(),
    avatarUrl: z
      .string()
      .url("URL ảnh đại diện không hợp lệ")
      .optional()
      .nullable(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "Cần ít nhất một trường để cập nhật",
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
