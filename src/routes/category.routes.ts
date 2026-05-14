import { Router } from 'express';
import {
  getCategories, getDeletedCategories, getCategoryById, getCategoryBySlug,
  createCategory, updateCategory, deleteCategory, restoreCategory, toggleCategoryStatus,
} from '../controller/category.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/role.middleware';
import {
  validateCreateCategory,
  validateGetCategoriesQuery,
  validateToggleCategoryStatus,
  validateUpdateCategory,
} from '../middleware/validate/category.validate';

const router = Router();

router.get('/', validateGetCategoriesQuery, getCategories);
router.get('/slug/:slug', getCategoryBySlug);
router.get('/deleted', authenticate, requireAdmin, getDeletedCategories);
router.get('/:id', getCategoryById);
router.post('/', authenticate, requireAdmin, validateCreateCategory, createCategory);
router.put('/:id', authenticate, requireAdmin, validateUpdateCategory, updateCategory);
router.delete('/:id', authenticate, requireAdmin, deleteCategory);
router.post('/:id/restore', authenticate, requireAdmin, restoreCategory);
router.patch('/:id/status', authenticate, requireAdmin, validateToggleCategoryStatus, toggleCategoryStatus);

export default router;
