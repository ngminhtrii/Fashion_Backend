import crypto from 'crypto';
import { generateOrderCode } from '../../common/utils/order-code';

export const buildVnpayPaymentUrl = (
  orderId: string,
  amount: number,
  orderCode: string,
): string => {
  const tmnCode = process.env.VNPAY_TMN_CODE || '';
  const secretKey = process.env.VNPAY_HASH_SECRET || '';
  const vnpUrl = process.env.VNPAY_URL || '';
  const returnUrl = process.env.VNPAY_RETURN_URL || '';

  const date = new Date();
  const pad = (n: number, l = 2) => String(n).padStart(l, '0');
  const createDate = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;

  const params: Record<string, string> = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: tmnCode,
    vnp_Amount: String(amount * 100),
    vnp_CreateDate: createDate,
    vnp_CurrCode: 'VND',
    vnp_IpAddr: '127.0.0.1',
    vnp_Locale: 'vn',
    vnp_OrderInfo: `Payment for order ${orderCode}`,
    vnp_OrderType: 'other',
    vnp_ReturnUrl: returnUrl,
    vnp_TxnRef: orderId,
  };

  const sortedKeys = Object.keys(params).sort();
  const signData = sortedKeys.map((k) => `${k}=${params[k]}`).join('&');
  const hmac = crypto.createHmac('sha512', secretKey);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  params.vnp_SecureHash = signed;
  const queryString = Object.keys(params)
    .sort()
    .map((k) => `${k}=${encodeURIComponent(params[k])}`)
    .join('&');

  return `${vnpUrl}?${queryString}`;
};

export const verifyVnpaySecureHash = (query: Record<string, string>): boolean => {
  const secureHash = query.vnp_SecureHash;
  const secretKey = process.env.VNPAY_HASH_SECRET || '';
  const paramsForHash = { ...query };
  delete paramsForHash.vnp_SecureHash;
  delete paramsForHash.vnp_SecureHashType;

  const sortedKeys = Object.keys(paramsForHash).sort();
  const signData = sortedKeys.map((k) => `${k}=${paramsForHash[k]}`).join('&');
  const hmac = crypto.createHmac('sha512', secretKey);
  const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

  return signed === secureHash;
};
