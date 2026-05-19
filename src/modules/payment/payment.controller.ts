import { Request, Response } from "express";
import { asyncHandler } from "../../common/utils/async-handler";
import { successResponse } from "../../common/utils/response";
import { paymentService } from "./payment.service";
import { queryToStringRecord } from "./vnpay.utils";

export const verifyVnpayPayment = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const query = queryToStringRecord(
      req.query as Record<string, unknown>,
    );
    const result = await paymentService.verifyVnpayQuery(query);
    successResponse(res, result, "Payment verification completed");
  },
);

export const vnpayIpn = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const query = queryToStringRecord(
      req.query as Record<string, unknown>,
    );
    const payload = await paymentService.handleVnpayIpn(query);
    res.status(200).json({ RspCode: payload.rspCode, Message: payload.message });
  },
);
