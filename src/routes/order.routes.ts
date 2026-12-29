import { Router } from 'express';
import {
  getOrders, createOrder, getOrderById, cancelOrder,
  getUserCancelRequests, updateOrderStatus, getCancelRequests,
  processCancelRequest, repayOrder,
  submitReturnRequest, getUserReturnRequests, updateReturnTracking,
  getReturnRequests, processReturnRequest, completePostDeliveryReturn,
  confirmOrder, patchShippingStatus, markDelivered, markDeliveryFailed, refundOrder,
  prepareOrder, assignShipper, retryDelivery, awaitReturn, completeReturn, listShippers,
} from '../controller/order.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/role.middleware';

const router = Router();

router.use(authenticate);

router.get('/', getOrders);
router.post('/', createOrder);
router.get('/shippers', requireAdmin, listShippers);
router.get('/user-cancel-requests', getUserCancelRequests);
router.get('/user-return-requests', getUserReturnRequests);
router.get('/cancel-requests', requireAdmin, getCancelRequests);
router.get('/return-requests', requireAdmin, getReturnRequests);
router.post('/cancel-requests/:requestId/process', requireAdmin, processCancelRequest);
router.post('/return-requests/:requestId/process', requireAdmin, processReturnRequest);
router.post('/return-requests/:requestId/complete', requireAdmin, completePostDeliveryReturn);
router.patch('/return-requests/:requestId/tracking', updateReturnTracking);
router.get('/:id', getOrderById);
router.post('/:id/cancel', cancelOrder);
router.post('/:id/return-request', submitReturnRequest);
router.patch('/:id/confirm', requireAdmin, confirmOrder);
router.patch('/:id/prepare', requireAdmin, prepareOrder);
router.post('/:id/assign-shipper', requireAdmin, assignShipper);
router.post('/:id/retry-delivery', requireAdmin, retryDelivery);
router.post('/:id/await-return', requireAdmin, awaitReturn);
router.post('/:id/complete-return', requireAdmin, completeReturn);
router.patch('/:id/shipping-status', requireAdmin, patchShippingStatus);
router.patch('/:id/mark-delivered', requireAdmin, markDelivered);
router.patch('/:id/mark-delivery-failed', requireAdmin, markDeliveryFailed);
router.post('/:id/refund', requireAdmin, refundOrder);
router.patch('/:id/status', requireAdmin, updateOrderStatus);
router.post('/:id/repay', repayOrder);

export default router;
