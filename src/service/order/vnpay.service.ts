import crypto from "crypto";

const sortVnpParams = (
  params: Record<string, string>,
): Record<string, string> => {
  const sorted: Record<string, string> = {};
  for (const key of Object.keys(params).sort()) {
    const encodedKey = encodeURIComponent(key);
    const encodedValue = encodeURIComponent(params[key]);
    sorted[encodedKey] = encodedValue;
  }
  return sorted;
};

const buildCanonicalQuery = (params: Record<string, string>): string =>
  Object.entries(sortVnpParams(params))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

export const buildVnpayPaymentUrl = (
  orderId: string,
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
      "VNPAY is not configured correctly: missing TMN code/hash secret",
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
    // Keep ASCII/no spaces to avoid provider-specific encoding differences for checksum.
    vnp_OrderInfo: `Payment_for_order_${orderCode}`,
    vnp_OrderType: "other",
    vnp_ReturnUrl: returnUrl,
    vnp_TxnRef: orderId,
  };

  const signData = buildCanonicalQuery(params);
  const hmac = crypto.createHmac("sha512", secretKey);
  const signed = hmac.update(Buffer.from(signData, "utf-8")).digest("hex");

  params.vnp_SecureHash = signed;
  const queryString = buildCanonicalQuery(params);
  const paymentUrl = `${vnpUrl}?${queryString}`;

  if (process.env.NODE_ENV !== "production") {
    // Debug payload for VNPay signature mismatch troubleshooting.
    console.log("[VNPAY_DEBUG]", {
      tmnCode,
      returnUrl,
      amount: params.vnp_Amount,
      txnRef: params.vnp_TxnRef,
      createDate,
      signData,
      signed,
      paymentUrl,
    });
  }

  return paymentUrl;
};

export const verifyVnpaySecureHash = (
  query: Record<string, string>,
): boolean => {
  const secureHash = query.vnp_SecureHash;
  const secretKey = (process.env.VNPAY_HASH_SECRET || "").trim();
  const paramsForHash = { ...query };
  delete paramsForHash.vnp_SecureHash;
  delete paramsForHash.vnp_SecureHashType;

  const signData = buildCanonicalQuery(paramsForHash);
  const hmac = crypto.createHmac("sha512", secretKey);
  const signed = hmac.update(Buffer.from(signData, "utf-8")).digest("hex");

  return signed === secureHash;
};
