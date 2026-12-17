import { Router } from 'express';
import {
  getProducts, getDeletedProducts, getProductById, getProductBySlug,
  compareProducts, searchCompareProducts,
  createProduct, updateProduct, deleteProduct, restoreProduct, toggleProductStatus,
  downloadProductImportTemplate, importProducts,
  getProductReviews, getStoreStats, deleteProductImage, refreshProductStockStatus, uploadProductImages, setProductMainImage, reorderProductImages,
} from '../controller/product.controller';
import {
  createProductQuestion,
  listAnsweredQuestions,
} from '../controller/product-question.controller';
import { createProductQuestionSchema } from '../dto/product-question/product-question.schemas';
import { validateBody } from '../middleware/validate.middleware';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/role.middleware';
import { uploadProductImages as multerUploadProductImages, uploadProductImportFile } from '../config/upload';
import {
  validateCreateProduct,
  validateGetProductsQuery,
  validateToggleProductStatus,
  validateUpdateProduct,
} from '../middleware/validate/product.validate';

const router = Router();

router.get('/', validateGetProductsQuery, getProducts);
router.get('/compare', compareProducts);
router.get('/compare/suggestions', searchCompareProducts);
router.get('/store-stats', getStoreStats);
router.get('/deleted', authenticate, requireAdmin, getDeletedProducts);
router.get('/import/template', authenticate, requireAdmin, downloadProductImportTemplate);
router.post(
  '/import',
  authenticate,
  requireAdmin,
  uploadProductImportFile.single('importFile'),
  importProducts,
);
router.get('/slug/:slug', getProductBySlug);
router.get('/:id', getProductById);
router.get('/:id/reviews', getProductReviews);
router.get('/:id/questions', listAnsweredQuestions);
router.post('/:id/questions', authenticate, validateBody(createProductQuestionSchema), createProductQuestion);
router.post('/', authenticate, requireAdmin, multerUploadProductImages.array('images', 10), validateCreateProduct, createProduct);
router.put('/:id', authenticate, requireAdmin, validateUpdateProduct, updateProduct);
router.delete('/:id', authenticate, requireAdmin, deleteProduct);
router.post('/:id/restore', authenticate, requireAdmin, restoreProduct);
router.patch('/:id/status', authenticate, requireAdmin, validateToggleProductStatus, toggleProductStatus);
router.post('/:id/update-stock-status', authenticate, requireAdmin, refreshProductStockStatus);
router.post('/:id/images', authenticate, requireAdmin, multerUploadProductImages.array('images', 10), uploadProductImages);
router.delete('/:id/images/:imageId', authenticate, requireAdmin, deleteProductImage);
router.patch('/:id/images/:imageId/main', authenticate, requireAdmin, setProductMainImage);
router.patch('/:id/images/reorder', authenticate, requireAdmin, reorderProductImages);

export default router;
