import { Router } from 'express';
import {
  getCategories, getDeletedCategories, getCategoryById,
  createCategory, updateCategory, deleteCategory, restoreCategory, toggleCategoryStatus,
} from '../controller/category.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/admin.middleware';

const router = Router();

router.get('/', getCategories);
router.get('/deleted', authenticate, requireAdmin, getDeletedCategories);
router.get('/:id', getCategoryById);
router.post('/', authenticate, requireAdmin, createCategory);
router.put('/:id', authenticate, requireAdmin, updateCategory);
router.delete('/:id', authenticate, requireAdmin, deleteCategory);
router.post('/:id/restore', authenticate, requireAdmin, restoreCategory);
router.patch('/:id/status', authenticate, requireAdmin, toggleCategoryStatus);

export default router;
