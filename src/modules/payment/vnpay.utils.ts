import crypto from "crypto";

/** VNPAY vnp_TxnRef: Alphanumeric[1,100] — no underscores/special chars. */
export const generateGatewayTxnRef = (orderId: string): string =>
  `ORDER${orderId}T${Date.now()}`;

/** Resolve order id from VNPAY txn ref (current, legacy underscore, or bare id). */
export const parseOrderIdFromTxnRef = (txnRef: string): string | null => {
  const current = /^ORDER(.+)T\d+$/.exec(txnRef);
  if (current?.[1]) return current[1];
  const legacyUnderscore = /^ORDER_(.+)_\d+$/.exec(txnRef);
  if (legacyUnderscore?.[1]) return legacyUnderscore[1];
  if (/^[A-Za-z0-9]+$/.test(txnRef) && !txnRef.startsWith("ORDER")) {
    return txnRef;
  }
  if (/^\d+$/.test(txnRef)) return txnRef;
  return null;
};

const sortVnpParams = (
  params: Record<string, string>,
): Record<string, string> => {
  const sorted: Record<string, string> = {};
  for (const key of Object.keys(params).sort()) {
    sorted[encodeURIComponent(key)] = encodeURIComponent(params[key]);
  }
  return sorted;
};

export const buildCanonicalQuery = (params: Record<string, string>): string =>
  Object.entries(sortVnpParams(params))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");

export const verifyVnpaySecureHash = (
  query: Record<string, string>,
): boolean => {
  const secureHash = query.vnp_SecureHash;
  if (!secureHash) return false;

  const secretKey = (process.env.VNPAY_HASH_SECRET || "").trim();
  const paramsForHash = { ...query };
  delete paramsForHash.vnp_SecureHash;
  delete paramsForHash.vnp_SecureHashType;

  const signData = buildCanonicalQuery(paramsForHash);
  const signed = crypto
    .createHmac("sha512", secretKey)
    .update(Buffer.from(signData, "utf-8"))
    .digest("hex");

  return signed === secureHash;
};

export const queryToStringRecord = (
  query: Record<string, unknown>,
): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value)) {
      out[key] = String(value[0] ?? "");
    } else {
      out[key] = String(value);
    }
  }
  return out;
};
