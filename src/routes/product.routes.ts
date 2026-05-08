import { Router } from 'express';
import {
  getProducts, getDeletedProducts, getProductById, getProductBySlug,
  createProduct, updateProduct, deleteProduct, restoreProduct, toggleProductStatus,
  getProductReviews, deleteProductImage, refreshProductStockStatus,
} from '../controller/product.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/role.middleware';
import { uploadProductImages } from '../config/cloudinary';
import {
  validateCreateProduct,
  validateGetProductsQuery,
  validateToggleProductStatus,
  validateUpdateProduct,
} from '../middleware/validate/product.validate';

const router = Router();

router.get('/', validateGetProductsQuery, getProducts);
router.get('/deleted', authenticate, requireAdmin, getDeletedProducts);
router.get('/slug/:slug', getProductBySlug);
router.get('/:id', getProductById);
router.get('/:id/reviews', getProductReviews);
router.post('/', authenticate, requireAdmin, uploadProductImages.array('images', 10), validateCreateProduct, createProduct);
router.put('/:id', authenticate, requireAdmin, validateUpdateProduct, updateProduct);
router.delete('/:id', authenticate, requireAdmin, deleteProduct);
router.post('/:id/restore', authenticate, requireAdmin, restoreProduct);
router.patch('/:id/status', authenticate, requireAdmin, validateToggleProductStatus, toggleProductStatus);
router.post('/:id/update-stock-status', authenticate, requireAdmin, refreshProductStockStatus);
router.delete('/:id/images/:imageId', authenticate, requireAdmin, deleteProductImage);

export default router;
