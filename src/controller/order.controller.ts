import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import crypto from 'crypto';
import { Decimal } from '@prisma/client/runtime/library';
import prisma from '../config/database';
import { successResponse, errorResponse, paginatedResponse, buildPagination } from '../common/utils/response';
import { getPaginationParams } from '../common/utils/pagination';
import { readPathParam, firstQueryString } from '../common/utils/request';
import { AuthRequest } from '../middleware/auth.middleware';

const generateOrderCode = (): string => {
  const now = new Date();
  const pad = (n: number, l = 2) => String(n).padStart(l, '0');
  return `DH${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
};

const applyCouponDiscount = (subTotal: number, coupon: { type: string; value: Decimal; maxDiscount: Decimal | null }): number => {
  let discount = 0;
  if (coupon.type === 'percent') {
    discount = (subTotal * Number(coupon.value)) / 100;
    if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount));
  } else {
    discount = Number(coupon.value);
  }
  return Math.min(discount, subTotal);
};

export const getOrders = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const isAdmin = req.user!.role === 'admin';
    const status = firstQueryString(req.query.status);
    const paymentStatus = firstQueryString(req.query.paymentStatus);
    const search = firstQueryString(req.query.search);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = {};
    if (!isAdmin) where.userId = req.user!.id;
    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (search && isAdmin) where.code = { contains: search, mode: 'insensitive' };

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        skip, take: limit,
        include: {
          items: { take: 3, select: { id: true, productName: true, image: true, quantity: true, price: true } },
          user: isAdmin ? { select: { id: true, name: true, email: true } } : false,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.count({ where }),
    ]);

    paginatedResponse(res, orders, buildPagination(page, limit, total));
  } catch (err) { next(err); }
};

const createOrderSchema = z.object({
  addressId: z.string().regex(/^\d+$/, "ID must be numeric"),
  paymentMethod: z.enum(['cod', 'vnpay']),
  note: z.string().max(500).optional(),
  couponCode: z.string().optional(),
});

export const createOrder = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { addressId, paymentMethod, note, couponCode } = createOrderSchema.parse(req.body);
    const userId = req.user!.id;

    const address = await prisma.address.findFirst({ where: { id: addressId, userId } });
    if (!address) { errorResponse(res, 'Address not found', 404); return; }

    const cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          where: { isSelected: true },
          include: {
            variant: {
              include: {
                product: { select: { name: true } },
                images: { where: { isMain: true }, take: 1 },
                sizes: { where: { sizeId: { not: undefined } } },
              },
            },
            size: true,
          },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      errorResponse(res, 'No selected items in cart', 400);
      return;
    }

    const subTotal = cart.items.reduce((acc: number, item: any) => acc + Number(item.price) * item.quantity, 0);
    const shippingFee = 30000;
    let discount = 0;
    let couponData = null;

    if (couponCode) {
      const coupon = await prisma.coupon.findFirst({
        where: { code: couponCode, status: 'active', startDate: { lte: new Date() }, endDate: { gte: new Date() } },
      });

      if (!coupon) { errorResponse(res, 'Invalid or expired coupon', 400); return; }
      if (Number(coupon.minOrderValue) > subTotal) {
        errorResponse(res, `Minimum order value is ${coupon.minOrderValue}`, 400);
        return;
      }
      if (coupon.maxUses && coupon.currentUses >= coupon.maxUses) {
        errorResponse(res, 'Coupon has reached its usage limit', 400);
        return;
      }

      const userCoupon = await prisma.userCoupon.findUnique({
        where: { userId_couponId: { userId, couponId: coupon.id } },
      });
      if (userCoupon?.isUsed) { errorResponse(res, 'You have already used this coupon', 400); return; }

      discount = applyCouponDiscount(subTotal, coupon);
      couponData = coupon;
    }

    const total = subTotal + shippingFee - discount;
    const code = generateOrderCode();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const order = await prisma.$transaction(async (tx: any) => {
      for (const item of cart.items) {
        const variantSize = await tx.variantSize.findUnique({
          where: { variantId_sizeId: { variantId: item.variantId, sizeId: item.sizeId } },
        });
        if (!variantSize || variantSize.quantity < item.quantity) {
          throw new Error(`Insufficient stock for ${item.productName}`);
        }
      }

      const newOrder = await tx.order.create({
        data: {
          code,
          userId,
          shippingName: address.name,
          shippingPhone: address.phone,
          shippingProvince: address.province,
          shippingDistrict: address.district,
          shippingWard: address.ward,
          shippingDetail: address.detail,
          note,
          subTotal,
          shippingFee,
          discount,
          totalAfterDiscountAndShipping: total,
          paymentMethod,
          couponId: couponData?.id,
          couponCode: couponData?.code,
          couponType: couponData?.type,
          couponValue: couponData?.value,
          couponMaxDiscount: couponData?.maxDiscount,
          items: {
            create: cart.items.map((item: any) => ({
              variantId: item.variantId,
              sizeId: item.sizeId,
              productName: item.productName,
              quantity: item.quantity,
              price: item.price,
              image: item.image,
            })),
          },
          statusHistory: {
            create: { status: 'pending', note: 'Order placed', updatedById: userId },
          },
          paymentHistory: {
            create: { status: 'pending', method: paymentMethod },
          },
        },
        include: { items: true },
      });

      for (const item of cart.items) {
        await tx.variantSize.update({
          where: { variantId_sizeId: { variantId: item.variantId, sizeId: item.sizeId } },
          data: { quantity: { decrement: item.quantity } },
        });
      }

      if (couponData) {
        await tx.coupon.update({ where: { id: couponData.id }, data: { currentUses: { increment: 1 } } });

        const userCoupon = await tx.userCoupon.findUnique({
          where: { userId_couponId: { userId, couponId: couponData.id } },
        });
        if (userCoupon) {
          await tx.userCoupon.update({
            where: { userId_couponId: { userId, couponId: couponData.id } },
            data: { isUsed: true, usedAt: new Date() },
          });
        }
      }

      await tx.cartItem.deleteMany({
        where: { cartId: cart.id, isSelected: true },
      });

      await tx.order.update({ where: { id: newOrder.id }, data: { inventoryDeducted: true } });

      return newOrder;
    });

    const fullOrder = await prisma.order.findUnique({
      where: { id: order.id },
      include: { items: true, statusHistory: true },
    });

    successResponse(res, fullOrder, 'Order created', 201);
  } catch (err) { next(err); }
};

export const getOrderById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const isAdmin = req.user!.role === 'admin';
    const orderId = readPathParam(req.params.id, 'order id');
    const where = { id: orderId, ...(isAdmin ? {} : { userId: req.user!.id }) };

    const order = await prisma.order.findFirst({
      where,
      include: {
        items: {
          include: {
            variant: { include: { color: true, product: { select: { id: true, name: true, slug: true } } } },
            size: true,
            review: { select: { id: true, rating: true } },
          },
        },
        statusHistory: { orderBy: { updatedAt: 'asc' } },
        paymentHistory: { orderBy: { updatedAt: 'asc' } },
        cancelRequest: true,
        user: isAdmin ? { select: { id: true, name: true, email: true, phone: true } } : false,
      },
    });

    if (!order) { errorResponse(res, 'Order not found', 404); return; }
    successResponse(res, order, 'Order retrieved');
  } catch (err) { next(err); }
};

export const cancelOrder = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'order id');
    const { reason } = z.object({ reason: z.string().min(5) }).parse(req.body);
    const userId = req.user!.id;

    const order = await prisma.order.findFirst({ where: { id, userId } });
    if (!order) { errorResponse(res, 'Order not found', 404); return; }

    if (order.status === 'cancelled') { errorResponse(res, 'Order already cancelled', 400); return; }
    if (['delivered', 'shipping'].includes(order.status)) {
      errorResponse(res, 'Cannot cancel a delivered or shipping order', 400);
      return;
    }

    if (order.status === 'pending') {
      await prisma.$transaction(async (tx: any) => {
        await tx.order.update({
          where: { id },
          data: { status: 'cancelled', cancelReason: reason, cancelledAt: new Date() },
        });

        await tx.orderStatusHistory.create({
          data: { orderId: id, status: 'cancelled', note: reason, updatedById: userId },
        });

        if (order.inventoryDeducted) {
          const items = await tx.orderItem.findMany({ where: { orderId: id } });
          for (const item of items as Array<{ variantId: string; sizeId: string; quantity: number }>) {
            await tx.variantSize.update({
              where: { variantId_sizeId: { variantId: item.variantId, sizeId: item.sizeId } },
              data: { quantity: { increment: item.quantity } },
            });
          }
        }

        if (order.couponId) {
          await tx.coupon.update({ where: { id: order.couponId }, data: { currentUses: { decrement: 1 } } });
          await tx.userCoupon.updateMany({
            where: { userId, couponId: order.couponId },
            data: { isUsed: false, usedAt: null },
          });
        }
      });

      successResponse(res, null, 'Order cancelled');
    } else if (order.status === 'confirmed') {
      const existingRequest = await prisma.cancelRequest.findUnique({ where: { orderId: id } });
      if (existingRequest) { errorResponse(res, 'Cancel request already submitted', 409); return; }

      const request = await prisma.$transaction(async (tx: any) => {
        const req = await tx.cancelRequest.create({ data: { orderId: id, userId, reason } });
        await tx.order.update({ where: { id }, data: { hasCancelRequest: true } });
        return req;
      });

      successResponse(res, request, 'Cancel request submitted', 201);
    } else {
      errorResponse(res, 'Cannot cancel this order', 400);
    }
  } catch (err) { next(err); }
};

export const getUserCancelRequests = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const requests = await prisma.cancelRequest.findMany({
      where: { userId: req.user!.id },
      include: { order: { select: { id: true, code: true, status: true, totalAfterDiscountAndShipping: true } } },
      orderBy: { createdAt: 'desc' },
    });

    successResponse(res, requests, 'Cancel requests retrieved');
  } catch (err) { next(err); }
};

export const updateOrderStatus = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'order id');
    const { status, note } = z.object({
      status: z.enum(['confirmed', 'shipping', 'delivered']),
      note: z.string().optional(),
    }).parse(req.body);

    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) { errorResponse(res, 'Order not found', 404); return; }

    const validTransitions: Record<string, string[]> = {
      pending: ['confirmed'],
      confirmed: ['shipping'],
      shipping: ['delivered'],
    };

    if (!validTransitions[order.status]?.includes(status)) {
      errorResponse(res, `Cannot transition from ${order.status} to ${status}`, 400);
      return;
    }

    const updateData: Record<string, unknown> = { status };
    if (status === 'confirmed') updateData.confirmedAt = new Date();
    if (status === 'shipping') updateData.shippingAt = new Date();
    if (status === 'delivered') updateData.deliveredAt = new Date();

    await prisma.$transaction([
      prisma.order.update({ where: { id }, data: updateData }),
      prisma.orderStatusHistory.create({
        data: { orderId: id, status, note, updatedById: req.user!.id },
      }),
    ]);

    successResponse(res, null, `Order status updated to ${status}`);
  } catch (err) { next(err); }
};

export const getCancelRequests = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const status = firstQueryString(req.query.status);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const where: any = { ...(status && { status }) };

    const [requests, total] = await Promise.all([
      prisma.cancelRequest.findMany({
        where,
        skip, take: limit,
        include: {
          order: { select: { id: true, code: true, status: true, totalAfterDiscountAndShipping: true } },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.cancelRequest.count({ where }),
    ]);

    paginatedResponse(res, requests, buildPagination(page, limit, total));
  } catch (err) { next(err); }
};

export const processCancelRequest = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const requestId = readPathParam(req.params.requestId, 'request id');
    const { status, adminResponse } = z.object({
      status: z.enum(['approved', 'rejected']),
      adminResponse: z.string().optional(),
    }).parse(req.body);

    const cancelReq = await prisma.cancelRequest.findUnique({
      where: { id: requestId },
    });

    if (!cancelReq) { errorResponse(res, 'Cancel request not found', 404); return; }
    if (cancelReq.status !== 'pending') { errorResponse(res, 'Request already processed', 400); return; }

    const order = await prisma.order.findUnique({ where: { id: cancelReq.orderId } });
    if (!order) { errorResponse(res, 'Order not found', 404); return; }

    await prisma.$transaction(async (tx) => {
      await tx.cancelRequest.update({
        where: { id: requestId },
        data: { status, adminResponse, resolvedAt: new Date() },
      });

      if (status === 'approved') {
        await tx.order.update({
          where: { id: cancelReq.orderId },
          data: {
            status: 'cancelled',
            cancelReason: cancelReq.reason,
            cancelledAt: new Date(),
            hasCancelRequest: false,
            ...(order.paymentStatus === 'paid' && { paymentStatus: 'failed' }),
          },
        });

        await tx.orderStatusHistory.create({
          data: { orderId: cancelReq.orderId, status: 'cancelled', note: `Cancel request approved: ${adminResponse}`, updatedById: req.user!.id },
        });

        if (order.inventoryDeducted) {
          const items = await tx.orderItem.findMany({ where: { orderId: cancelReq.orderId } });
          for (const item of items) {
            await tx.variantSize.update({
              where: { variantId_sizeId: { variantId: item.variantId, sizeId: item.sizeId } },
              data: { quantity: { increment: item.quantity } },
            });
          }
        }

        if (order.couponId) {
          await tx.coupon.update({ where: { id: order.couponId }, data: { currentUses: { decrement: 1 } } });
        }
      } else {
        await tx.order.update({ where: { id: cancelReq.orderId }, data: { hasCancelRequest: false } });
      }
    });

    successResponse(res, null, `Cancel request ${status.toLowerCase()}`);
  } catch (err) { next(err); }
};

export const repayOrder = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const id = readPathParam(req.params.id, 'order id');

    const order = await prisma.order.findFirst({
      where: { id, userId: req.user!.id, paymentMethod: 'vnpay', paymentStatus: 'failed' },
    });

    if (!order) { errorResponse(res, 'Order not found or not eligible for repayment', 404); return; }

    const paymentUrl = buildVnpayUrl(order.id, Number(order.totalAfterDiscountAndShipping), order.code);
    successResponse(res, { paymentUrl }, 'Payment URL generated');
  } catch (err) { next(err); }
};

const buildVnpayUrl = (orderId: string, amount: number, orderCode: string): string => {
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
  const queryString = Object.keys(params).sort().map((k) => `${k}=${encodeURIComponent(params[k])}`).join('&');

  return `${vnpUrl}?${queryString}`;
};

export const vnpayCallback = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = req.query as Record<string, string>;
    const secureHash = query.vnp_SecureHash;
    const orderId = query.vnp_TxnRef;
    const responseCode = query.vnp_ResponseCode;
    const transactionId = query.vnp_TransactionNo;
    const amount = parseInt(query.vnp_Amount) / 100;

    const secretKey = process.env.VNPAY_HASH_SECRET || '';
    const paramsForHash = { ...query };
    delete paramsForHash.vnp_SecureHash;
    delete paramsForHash.vnp_SecureHashType;

    const sortedKeys = Object.keys(paramsForHash).sort();
    const signData = sortedKeys.map((k) => `${k}=${paramsForHash[k]}`).join('&');
    const hmac = crypto.createHmac('sha512', secretKey);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    const isValid = signed === secureHash;
    const isSuccess = responseCode === '00' && isValid;

    const order = await prisma.order.findUnique({ where: { id: orderId } });

    if (order) {
      await prisma.$transaction([
        prisma.order.update({
          where: { id: orderId },
          data: {
            paymentStatus: isSuccess ? 'paid' : 'failed',
            paymentTransactionId: transactionId,
            paidAt: isSuccess ? new Date() : null,
          },
        }),
        prisma.orderPaymentHistory.create({
          data: {
            orderId,
            status: isSuccess ? 'paid' : 'failed',
            transactionId,
            amount,
            method: 'vnpay',
            responseData: query,
          },
        }),
      ]);
    }

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    res.redirect(`${clientUrl}/orders/${orderId}?payment=${isSuccess ? 'success' : 'failed'}`);
  } catch (err) { next(err); }
};

export const vnpayIpn = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const query = req.query as Record<string, string>;
    const secureHash = query.vnp_SecureHash;
    const orderId = query.vnp_TxnRef;
    const responseCode = query.vnp_ResponseCode;
    const transactionId = query.vnp_TransactionNo;
    const amount = parseInt(query.vnp_Amount) / 100;

    const secretKey = process.env.VNPAY_HASH_SECRET || '';
    const paramsForHash = { ...query };
    delete paramsForHash.vnp_SecureHash;
    delete paramsForHash.vnp_SecureHashType;

    const sortedKeys = Object.keys(paramsForHash).sort();
    const signData = sortedKeys.map((k) => `${k}=${paramsForHash[k]}`).join('&');
    const hmac = crypto.createHmac('sha512', secretKey);
    const signed = hmac.update(Buffer.from(signData, 'utf-8')).digest('hex');

    if (signed !== secureHash) {
      res.json({ RspCode: '97', Message: 'Invalid signature' });
      return;
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) { res.json({ RspCode: '01', Message: 'Order not found' }); return; }
    if (order.paymentStatus === 'paid') { res.json({ RspCode: '02', Message: 'Order already paid' }); return; }

    const isSuccess = responseCode === '00';
    await prisma.$transaction([
      prisma.order.update({
        where: { id: orderId },
        data: {
          paymentStatus: isSuccess ? 'paid' : 'failed',
          paymentTransactionId: transactionId,
          paidAt: isSuccess ? new Date() : null,
        },
      }),
      prisma.orderPaymentHistory.create({
        data: { orderId, status: isSuccess ? 'paid' : 'failed', transactionId, amount, method: 'vnpay', responseData: query },
      }),
    ]);

    res.json({ RspCode: '00', Message: 'Confirm Success' });
  } catch (err) { next(err); }
};
