import crypto from "crypto";
import { buildCanonicalQuery } from "./vnpay.utils";

export const buildVnpayPaymentUrl = (
  txnRef: string,
  amount: number,
  orderCode: string,
  clientIp?: string,
): string => {
  const tmnCode = (process.env.VNPAY_TMN_CODE || "").trim();
  const secretKey = (process.env.VNPAY_HASH_SECRET || "").trim();
  const vnpUrl = (process.env.VNPAY_URL || "").trim();
  const returnUrl = (process.env.VNPAY_RETURN_URL || "").trim();

  if (!tmnCode || !secretKey) {
    throw new Error(
      "VNPAY không được cấu hình chính xác: thiếu mã TMN/mật khẩu hash",
    );
  }

  const date = new Date();
  const pad = (n: number, l = 2) => String(n).padStart(l, "0");
  const createDate = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;

  const params: Record<string, string> = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: tmnCode,
    vnp_Amount: String(Math.round(amount * 100)),
    vnp_CreateDate: createDate,
    vnp_CurrCode: "VND",
    vnp_IpAddr: clientIp?.trim() || "127.0.0.1",
    vnp_Locale: "vn",
    vnp_OrderInfo: `Thanh_toan_cho_don_${orderCode}`,
    vnp_OrderType: "other",
    vnp_ReturnUrl: returnUrl,
    vnp_TxnRef: txnRef,
  };

  const signData = buildCanonicalQuery(params);
  const signed = crypto
    .createHmac("sha512", secretKey)
    .update(Buffer.from(signData, "utf-8"))
    .digest("hex");

  params.vnp_SecureHash = signed;
  const queryString = buildCanonicalQuery(params);

  return `${vnpUrl}?${queryString}`;
};
