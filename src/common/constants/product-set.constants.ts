export const PRODUCT_SET_SALE_STATUS = {
  SELLING: "selling",
  PAUSED: "paused",
  STOPPED: "stopped",
} as const;

export type ProductSetSaleStatus =
  (typeof PRODUCT_SET_SALE_STATUS)[keyof typeof PRODUCT_SET_SALE_STATUS];

export const isSellingStatus = (status: string): boolean =>
  status === PRODUCT_SET_SALE_STATUS.SELLING;
