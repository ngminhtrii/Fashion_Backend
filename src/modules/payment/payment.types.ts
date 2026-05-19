export type VnpayVerifyResult = {
  success: boolean;
  validSignature: boolean;
  paymentStatus: string;
  orderId?: string;
  orderCode?: string;
  transactionId?: string;
  amount?: number;
  message: string;
  gatewaySuccess: boolean;
};

export type VnpayIpnResult = {
  rspCode: string;
  message: string;
};
