import { Router } from 'express';
import {
  getSizes, getDeletedSizes, getSizeById, getSizesByType,
  createSize, updateSize, deleteSize, restoreSize,
} from '../controller/size.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/admin.middleware';

const router = Router();

router.get('/', getSizes);
router.get('/deleted', authenticate, requireAdmin, getDeletedSizes);
router.get('/by-type/:type', getSizesByType);
router.get('/:id', getSizeById);
router.post('/', authenticate, requireAdmin, createSize);
router.put('/:id', authenticate, requireAdmin, updateSize);
router.delete('/:id', authenticate, requireAdmin, deleteSize);
router.post('/:id/restore', authenticate, requireAdmin, restoreSize);

export default router;
