import { Router } from 'express';
import { getOverview, getDailyRevenue, getMonthlyRevenue, getTopSellingProducts } from '../controller/dashboard.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/admin.middleware';

const router = Router();

router.use(authenticate, requireAdmin);

router.get('/overview', getOverview);
router.get('/revenue/daily', getDailyRevenue);
router.get('/revenue/monthly', getMonthlyRevenue);
router.get('/products/top-selling', getTopSellingProducts);

export default router;
