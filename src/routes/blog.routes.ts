import { Router } from 'express';
import {
  getFashionNews,
  getPublicArticle,
  getTrendingKeywords,
  listAdminArticles,
  getAdminArticle,
  postGenerateArticle,
  postCreateDraftFromAi,
  postCreateArticle,
  putUpdateArticle,
  postRegenerateArticle,
  deleteArticle,
  getBlogCategories,
  getContentTypes,
  postUploadCoverImage,
} from '../controller/blog.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/role.middleware';
import { uploadBlogCoverImage } from '../config/upload';

const router = Router();

/** Public storefront */
router.get('/news', getFashionNews);
router.get('/articles/:slug', getPublicArticle);
router.get('/trending-keywords', getTrendingKeywords);

/** Admin CMS */
const admin = Router();
admin.use(authenticate, requireAdmin);
admin.get('/articles', listAdminArticles);
admin.get('/articles/:id', getAdminArticle);
admin.post('/articles', postCreateArticle);
admin.put('/articles/:id', putUpdateArticle);
admin.delete('/articles/:id', deleteArticle);
admin.post('/articles/generate', postGenerateArticle);
admin.post('/articles/generate-draft', postCreateDraftFromAi);
admin.post(
  '/articles/cover-image',
  uploadBlogCoverImage.single('image'),
  postUploadCoverImage,
);
admin.post('/articles/:id/regenerate', postRegenerateArticle);
admin.get('/categories', getBlogCategories);
admin.get('/content-types', getContentTypes);

router.use('/admin', admin);

export default router;
