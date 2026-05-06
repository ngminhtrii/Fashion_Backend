import { Router } from 'express';
import { getAllReviews, getReviewById, toggleReviewStatus } from '../controller/review.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/admin.middleware';

const router = Router();

router.get('/', authenticate, requireAdmin, getAllReviews);
router.get('/:id', getReviewById);
router.patch('/:id/status', authenticate, requireAdmin, toggleReviewStatus);

export default router;
