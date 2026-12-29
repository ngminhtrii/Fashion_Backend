import { Response } from "express";
import { AppError } from "../exceptions/app-error";
import { ErrorMessages } from "../common/constants/error-messages.vi";
import { asyncHandler } from "../common/utils/async-handler";
import { UPLOAD_FOLDERS } from "../common/utils/file-storage";
import {
  deleteUploadedFile,
  finalizeStoredUpload,
} from "../common/utils/cloudinary-storage";
import { AuthRequest } from "../middleware/auth.middleware";
import { orderService } from "../service/order.service";
import {
  createOrderSchema,
  cancelOrderBodySchema,
  updateOrderStatusBodySchema,
  processCancelRequestBodySchema,
  submitReturnRequestBodySchema,
  processReturnRequestBodySchema,
  completeReturnRequestBodySchema,
  updateReturnTrackingBodySchema,
  confirmOrderBodySchema,
  updateShippingStatusBodySchema,
  markDeliveryFailedBodySchema,
  refundOrderBodySchema,
  assignShipperBodySchema,
  shipperCodReconciliationQuerySchema,
  shipperDeclineOrderBodySchema,
} from "../dto/order/order.schemas";
import {
  respondSuccess,
  paginatedResponse,
  buildPagination,
} from "../common/utils/response";
import { getPaginationParams } from "../common/utils/pagination";
import {
  readPathParam,
  firstQueryString,
  resolveClientIp,
} from "../common/utils/request";

/**
 * Lấy danh sách đơn hàng
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getOrders = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await orderService.listOrders({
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
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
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
    const result = await orderService.createOrder(
      req.user!.id,
      body,
      resolveClientIp(req),
    );
    respondSuccess(res, result);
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
    const result = await orderService.getOrderById(
      orderId,
      req.user!.id,
      req.user!.role,
    );
    respondSuccess(res, result);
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
    respondSuccess(res, result);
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
    const result = await orderService.listUserCancelRequests(
      req.user!.id,
      firstQueryString(req.query.status),
    );
    respondSuccess(res, result);
  },
);

export const submitReturnRequest = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const body = submitReturnRequestBodySchema.parse(req.body);
    const result = await orderService.submitReturnRequest(
      id,
      req.user!.id,
      body,
    );
    respondSuccess(res, result, { statusCode: result.statusCode });
  },
);

export const getUserReturnRequests = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await orderService.listUserReturnRequests(req.user!.id);
    respondSuccess(res, result);
  },
);

export const updateReturnTracking = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const requestId = readPathParam(req.params.requestId, "request id");
    const { customerReturnTracking } = updateReturnTrackingBodySchema.parse(
      req.body,
    );
    const result = await orderService.updateReturnTracking(
      requestId,
      req.user!.id,
      customerReturnTracking,
    );
    respondSuccess(res, result);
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
    const result = await orderService.updateOrderStatus(
      id,
      req.user!.id,
      status,
      note,
    );
    respondSuccess(res, result);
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
    const result = await orderService.confirmOrder(id, req.user!.id, note);
    respondSuccess(res, result);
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
    const result = await orderService.updateShippingStatus(
      id,
      req.user!.id,
      status,
      note,
    );
    respondSuccess(res, result);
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
    const { note } = confirmOrderBodySchema.parse(req.body ?? {});
    const file = req.file;
    const isShipper = req.user!.role === "shipper";
    if (isShipper && (!file || file.size === 0)) {
      throw new AppError(ErrorMessages.ORDER_DELIVERY_PROOF_REQUIRED, 400);
    }
    try {
      const proofUrl = file
        ? (await finalizeStoredUpload(file, UPLOAD_FOLDERS.deliveryProofs, `delivery-${id}`)).path
        : undefined;
      const result = await orderService.markDelivered(
        id,
        req.user!.id,
        req.user!.role,
        note,
        proofUrl,
      );
      respondSuccess(res, result);
    } catch (error) {
      await deleteUploadedFile(file);
      throw error;
    }
  },
);

/**
 * Đánh dấu đơn hàng giao thất bại
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const markDeliveryFailed = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = markDeliveryFailedBodySchema.parse(req.body);
    const result = await orderService.markDeliveryFailed(
      id,
      req.user!.id,
      req.user!.role,
      note,
    );
    respondSuccess(res, result);
  },
);

export const prepareOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = confirmOrderBodySchema.parse(req.body);
    const result = await orderService.prepareOrder(id, req.user!.id, note);
    respondSuccess(res, result);
  },
);

export const assignShipper = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { shipperId, note } = assignShipperBodySchema.parse(req.body);
    const result = await orderService.assignShipper(
      id,
      req.user!.id,
      shipperId,
      note,
    );
    respondSuccess(res, result);
  },
);

export const retryDelivery = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = confirmOrderBodySchema.parse(req.body);
    const result = await orderService.retryDelivery(id, req.user!.id, note);
    respondSuccess(res, result);
  },
);

export const awaitReturn = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = confirmOrderBodySchema.parse(req.body);
    const result = await orderService.awaitReturn(id, req.user!.id, note);
    respondSuccess(res, result);
  },
);

export const completeReturn = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = confirmOrderBodySchema.parse(req.body ?? {});
    const result = await orderService.completeReturn(id, req.user!.id, note);
    respondSuccess(res, result);
  },
);

export const listShippers = asyncHandler(
  async (_req: AuthRequest, res: Response): Promise<void> => {
    const result = await orderService.listShippers();
    respondSuccess(res, result);
  },
);

export const listShipperOrders = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await orderService.listShipperOrders({
      userId: req.user!.id,
      role: req.user!.role,
      skip,
      limit,
      status: firstQueryString(req.query.status),
      search: firstQueryString(req.query.search),
    });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

export const getShipperOrderById = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const orderId = readPathParam(req.params.id, "order id");
    const result = await orderService.getShipperOrderById(
      orderId,
      req.user!.id,
      req.user!.role,
    );
    respondSuccess(res, result);
  },
);

export const getShipperDashboard = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const result = await orderService.getShipperDashboard(
      req.user!.id,
      req.user!.role,
    );
    respondSuccess(res, result);
  },
);

export const getShipperCodReconciliation = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { from, to } = shipperCodReconciliationQuerySchema.parse({
      from: firstQueryString(req.query.from),
      to: firstQueryString(req.query.to),
    });
    const result = await orderService.getShipperCodReconciliation(
      req.user!.id,
      req.user!.role,
      from,
      to,
    );
    respondSuccess(res, result);
  },
);

export const shipperAcceptOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = confirmOrderBodySchema.parse(req.body ?? {});
    const file = req.file;
    if (!file || file.size === 0) {
      throw new AppError(ErrorMessages.ORDER_PICKUP_PROOF_REQUIRED, 400);
    }
    try {
      const uploaded = await finalizeStoredUpload(
        file,
        UPLOAD_FOLDERS.deliveryProofs,
        `pickup-${id}`,
      );
      const result = await orderService.shipperAcceptOrder(
        id,
        req.user!.id,
        req.user!.role,
        note,
        uploaded.path,
      );
      respondSuccess(res, result);
    } catch (error) {
      await deleteUploadedFile(file);
      throw error;
    }
  },
);

export const shipperDeclineOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = shipperDeclineOrderBodySchema.parse(req.body ?? {});
    const result = await orderService.shipperDeclineOrder(
      id,
      req.user!.id,
      req.user!.role,
      note,
    );
    respondSuccess(res, result);
  },
);

export const shipperStartDelivery = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const { note } = confirmOrderBodySchema.parse(req.body ?? {});
    const result = await orderService.shipperStartDelivery(
      id,
      req.user!.id,
      req.user!.role,
      note,
    );
    respondSuccess(res, result);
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
    const result = await orderService.refundOrder(
      id,
      req.user!.id,
      partial,
      note,
    );
    respondSuccess(res, result);
  },
);

/**
 * Lấy danh sách yêu cầu hủy đơn hàng (admin)
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const getCancelRequests = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await orderService.listAdminCancelRequests({
      skip,
      limit,
      status: firstQueryString(req.query.status),
    });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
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
    const result = await orderService.processCancelRequest(
      requestId,
      req.user!.id,
      body,
    );
    respondSuccess(res, result);
  },
);

export const getReturnRequests = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const { page, limit, skip } = getPaginationParams(req);
    const result = await orderService.listAdminReturnRequests({
      skip,
      limit,
      status: firstQueryString(req.query.status),
    });
    paginatedResponse(
      res,
      result.data,
      buildPagination(page, limit, result.total),
      result.message,
    );
  },
);

export const processReturnRequest = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const requestId = readPathParam(req.params.requestId, "request id");
    const body = processReturnRequestBodySchema.parse(req.body);
    const result = await orderService.processReturnRequest(
      requestId,
      req.user!.id,
      body,
    );
    respondSuccess(res, result);
  },
);

export const completePostDeliveryReturn = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const requestId = readPathParam(req.params.requestId, "request id");
    const { note } = completeReturnRequestBodySchema.parse(req.body ?? {});
    const result = await orderService.completePostDeliveryReturn(
      requestId,
      req.user!.id,
      note,
    );
    respondSuccess(res, result);
  },
);

/**
 * Tạo lại link thanh toán VNPay
 * @param req - Request
 * @param res - Response
 * @returns void
 */
export const repayOrder = asyncHandler(
  async (req: AuthRequest, res: Response): Promise<void> => {
    const id = readPathParam(req.params.id, "order id");
    const result = await orderService.buildRepayPaymentUrl(
      id,
      req.user!.id,
      resolveClientIp(req),
    );
    respondSuccess(res, result);
  },
);
