import { describe, expect, it } from "vitest";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyOtpSchema,
} from "./auth.schemas";

describe("loginSchema", () => {
  it("accepts valid email and password", () => {
    const parsed = loginSchema.parse({
      email: " user@example.com ",
      password: " secret ",
    });
    expect(parsed.email).toBe("user@example.com");
    expect(parsed.password).toBe("secret");
  });

  it("rejects invalid email", () => {
    expect(() =>
      loginSchema.parse({ email: "not-email", password: "x" }),
    ).toThrow();
  });
});

describe("registerSchema", () => {
  it("rejects short password", () => {
    expect(() =>
      registerSchema.parse({
        name: "Nguyen Van A",
        email: "a@b.com",
        password: "short",
      }),
    ).toThrow();
  });
});

describe("verifyOtpSchema", () => {
  it("requires 6-digit OTP", () => {
    expect(() =>
      verifyOtpSchema.parse({ email: "a@b.com", otp: "12345" }),
    ).toThrow();
    expect(
      verifyOtpSchema.parse({ email: "a@b.com", otp: "123456" }).otp,
    ).toBe("123456");
  });
});

describe("resetPasswordSchema", () => {
  it("rejects mismatched confirm password", () => {
    expect(() =>
      resetPasswordSchema.parse({
        email: "a@b.com",
        otp: "123456",
        password: "Password1!",
        confirmPassword: "Password2!",
      }),
    ).toThrow();
  });
});

describe("changePasswordSchema", () => {
  it("requires matching new passwords", () => {
    expect(() =>
      changePasswordSchema.parse({
        currentPassword: "oldpass1",
        newPassword: "newpass123",
        confirmPassword: "newpass123",
      }),
    ).not.toThrow();
  });
});