import { Request, Response } from "express";
import { asyncHandler } from "../common/utils/async-handler";
import { AuthRequest } from "../middleware/auth.middleware";
import { orderService } from "../service/order/order.service";
import {
  createOrderSchema,
  cancelOrderBodySchema,
  updateOrderStatusBodySchema,
  processCancelRequestBodySchema,
  confirmOrderBodySchema,
  updateShippingStatusBodySchema,
  markDeliveryFailedBodySchema,
  refundOrderBodySchema,
} from "../dto/order/order.schemas";
import {
  successResponse,
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import { readPathParam, firstQueryString } from "../common/utils/request";
import { SuccessVi } from "../common/constants/success-messages.vi";

const resolveClientIp = (req: Request): string => {
  const forwarded = req.headers["x-forwarded-for"];
  const fromForwarded =
    typeof forwarded === "string"
      ? forwarded.split(",")[0]?.trim()
      : Array.isArray(forwarded)
        ? forwarded[0]?.split(",")[0]?.trim()
        : undefined;
  const rawIp =
    fromForwarded || req.ip || req.socket.remoteAddress || "127.0.0.1";
  if (rawIp === "::1" || rawIp === "0:0:0:0:0:0:0:1") return "127.0.0.1";
  if (rawIp.startsWith("::ffff:")) return rawIp.slice(7);
  return rawIp;
};

/**
 * Lấy danh sách đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getOrders = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const { orders, total } = await orderService.listOrders({
      userId: req.user!.id,
      role: req.user!.role,
      skip,
      limit,
      status: firstQueryString(req.query.status),
      paymentStatus: firstQueryString(req.query.paymentStatus),
      shippingStatus: firstQueryString(req.query.shippingStatus),
      search: firstQueryString(req.query.search),
    });
    paginatedResponse(
      res,
      orders,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  },
);

/**
 * Tạo đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const createOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const body = createOrderSchema.parse(req.body);
    const payload = await orderService.createOrder(
      req.user!.id,
      body,
      resolveClientIp(req),
    );
    successResponse(res, payload, "Order created", 201);
  },
);

/**
 * Lấy đơn hàng theo ID
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getOrderById = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const orderId = readPathParam(req.params.id, "order id");
    const order = await orderService.getOrderById(
      orderId,
      req.user!.id,
      req.user!.role,
    );
    successResponse(res, order, "Order retrieved");
  },
);

/**
 * Hủy đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const cancelOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { reason } = cancelOrderBodySchema.parse(req.body);
    const result = await orderService.cancelOrder(id, req.user!.id, reason);
    if (result.type === "cancelled") {
      successResponse(res, null, "Order cancelled");
    } else {
      respondSuccess(res, {
        data: result.data,
        message: "Cancel request submitted",
        statusCode: 201,
      });
    }
  },
);

/**
 * Lấy danh sách yêu cầu hủy đơn hàng của người dùng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getUserCancelRequests = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const requests = await orderService.listUserCancelRequests(req.user!.id);
    successResponse(res, requests, "Cancel requests retrieved");
  },
);

/**
 * Cập nhật trạng thái đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const updateOrderStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { status, note } = updateOrderStatusBodySchema.parse(req.body);
    await orderService.updateOrderStatus(id, req.user!.id, status, note);
    successResponse(res, null, `Order status updated to ${status}`);
  },
);

/**
 * Xác nhận đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const confirmOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = confirmOrderBodySchema.parse(req.body);
    await orderService.confirmOrder(id, req.user!.id, note);
    successResponse(res, null, "Order confirmed");
  },
);

/**
 * Cập nhật trạng thái vận chuyển
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const patchShippingStatus = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { status, note } = updateShippingStatusBodySchema.parse(req.body);
    await orderService.updateShippingStatus(id, req.user!.id, status, note);
    successResponse(res, null, "Shipping status updated");
  },
);

/**
 * Đánh dấu đơn hàng đã giao
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const markDelivered = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = confirmOrderBodySchema.parse(req.body);
    await orderService.markDelivered(id, req.user!.id, note);
    successResponse(res, null, "Order marked delivered");
  },
);

/**
 * Đánh dấu đơn hàng đã giao thất bại
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const markDeliveryFailed = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = markDeliveryFailedBodySchema.parse(req.body);
    await orderService.markDeliveryFailed(id, req.user!.id, note);
    successResponse(res, null, "Delivery marked failed");
  },
);

/**
 * Hoàn trả đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const refundOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { partial, note } = refundOrderBodySchema.parse(req.body);
    await orderService.refundOrder(id, req.user!.id, partial, note);
    successResponse(res, null, "Refund recorded");
  },
);

/**
 * Lấy danh sách yêu cầu hủy đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getCancelRequests = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const status = firstQueryString(req.query.status);
    const { requests, total } = await orderService.listAdminCancelRequests({
      skip,
      limit,
      status,
    });
    paginatedResponse(
      res,
      requests,
      buildPagination(page, limit, total),
      SuccessVi.LIST_RETRIEVED,
    );
  },
);

/**
 * Xử lý yêu cầu hủy đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const processCancelRequest = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const requestId = readPathParam(req.params.requestId, "request id");
    const body = processCancelRequestBodySchema.parse(req.body);
    const status = await orderService.processCancelRequest(
      requestId,
      req.user!.id,
      body,
    );
    successResponse(res, null, `Cancel request ${status.toLowerCase()}`);
  },
);

/**
 * Hoàn trả đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const repayOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const paymentUrl = await orderService.buildRepayPaymentUrl(
      id,
      req.user!.id,
      resolveClientIp(req),
    );
    successResponse(res, { paymentUrl }, "Payment URL generated");
  },
);
