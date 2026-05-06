import { Router } from 'express';
import {
  getCoupons, getCouponById, createCoupon, updateCoupon, deleteCoupon,
  collectCoupon, getMyCoupons, validateCoupon,
} from '../controller/coupon.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/admin.middleware';

const router = Router();

router.get('/', authenticate, getCoupons);
router.get('/my-coupons', authenticate, getMyCoupons);
router.post('/collect', authenticate, collectCoupon);
router.post('/validate', authenticate, validateCoupon);
router.get('/:id', authenticate, requireAdmin, getCouponById);
router.post('/', authenticate, requireAdmin, createCoupon);
router.put('/:id', authenticate, requireAdmin, updateCoupon);
router.delete('/:id', authenticate, requireAdmin, deleteCoupon);

export default router;
