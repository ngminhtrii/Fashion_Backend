import { Router } from 'express';
import {
  getOrders, createOrder, getOrderById, cancelOrder,
  getUserCancelRequests, updateOrderStatus, getCancelRequests,
  processCancelRequest, repayOrder, vnpayCallback, vnpayIpn,
} from '../controller/order.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/admin.middleware';

const router = Router();

router.get('/vnpay/callback', vnpayCallback);
router.post('/vnpay/ipn', vnpayIpn);

router.use(authenticate);

router.get('/', getOrders);
router.post('/', createOrder);
router.get('/user-cancel-requests', getUserCancelRequests);
router.get('/cancel-requests', requireAdmin, getCancelRequests);
router.post('/cancel-requests/:requestId/process', requireAdmin, processCancelRequest);
router.get('/:id', getOrderById);
router.post('/:id/cancel', cancelOrder);
router.patch('/:id/status', requireAdmin, updateOrderStatus);
router.post('/:id/repay', repayOrder);

export default router;
