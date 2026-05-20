import jwt, { SignOptions } from "jsonwebtoken";
import type { UserRole } from "../constants/auth.constants";

/**
 * Payload của JWT
 * @description Payload của JWT
 * @returns JwtPayload
 */
export interface JwtPayload {
  id: string;
  email: string;
  role: UserRole;
}

/**
 * Tạo access token
 * @param payload - payload của JWT
 * @returns access token
 */
export const generateAccessToken = (payload: JwtPayload): string => {
  const options: SignOptions = {
    expiresIn: (process.env.JWT_ACCESS_EXPIRES_IN ||
      "15m") as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET as string, options);
};

/**
 * Tạo refresh token
 * @param payload - payload của JWT
 * @returns refresh token
 */
export const generateRefreshToken = (payload: JwtPayload): string => {
  const options: SignOptions = {
    expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN ||
      "7d") as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, process.env.JWT_REFRESH_SECRET as string, options);
};

/**
 * Xác thực access token
 * @param token - token của JWT
 * @returns payload của JWT
 */
export const verifyAccessToken = (token: string): JwtPayload => {
  return jwt.verify(
    token,
    process.env.JWT_ACCESS_SECRET as string,
  ) as JwtPayload;
};

/**
 * Xác thực refresh token
 * @param token - token của JWT
 * @returns payload của JWT
 */
export const verifyRefreshToken = (token: string): JwtPayload => {
  return jwt.verify(
    token,
    process.env.JWT_REFRESH_SECRET as string,
  ) as JwtPayload;
};

/**
 * Lấy thời gian hết hạn của refresh token
 * @returns thời gian hết hạn của refresh token
 */
export const getRefreshTokenExpiryDate = (): Date => {
  const days =
    parseInt((process.env.JWT_REFRESH_EXPIRES_IN || "7d").replace("d", "")) ||
    7;
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};
