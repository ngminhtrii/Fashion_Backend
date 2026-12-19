import { Router } from 'express';
import {
  getProfile, updateProfile,
  getAddresses, createAddress, updateAddress, deleteAddress,
  getWishlist, addToWishlist, removeFromWishlist,
  getRecentlyViewed, recordProductView, removeRecentlyViewed,
  getMyReviews, createReview, updateReview, deleteReview, toggleLikeReview, getReviewableProducts,
  getAdminUsers, getAdminUserById, getAdminSessions, blockAdminUser, logoutAdminUser,
  updateAdminUserRole,
} from '../controller/user.controller';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/role.middleware';
import { uploadReviewImages } from '../config/upload';

const router = Router();

router.use(authenticate);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);

router.get('/addresses', getAddresses);
router.post('/addresses', createAddress);
router.put('/addresses/:id', updateAddress);
router.delete('/addresses/:id', deleteAddress);

router.get('/wishlist', getWishlist);
router.post('/wishlist', addToWishlist);
router.delete('/wishlist/:id', removeFromWishlist);

router.get('/recently-viewed', getRecentlyViewed);
router.post('/recently-viewed', recordProductView);
router.delete('/recently-viewed/:productId', removeRecentlyViewed);

router.get('/reviews/my-reviews', getMyReviews);
router.get('/reviews/reviewable-products', getReviewableProducts);
router.post('/reviews', uploadReviewImages.array('images', 5), createReview);
router.put('/reviews/:id', uploadReviewImages.array('images', 5), updateReview);
router.delete('/reviews/:id', deleteReview);
router.post('/reviews/:id/like', toggleLikeReview);

router.get('/admin/users', requireAdmin, getAdminUsers);
router.get('/admin/users/:id', requireAdmin, getAdminUserById);
router.get('/admin/sessions', requireAdmin, getAdminSessions);
router.patch('/admin/users/:id/block', requireAdmin, blockAdminUser);
router.patch('/admin/users/:id/role', requireAdmin, updateAdminUserRole);
router.delete('/admin/users/:id/sessions', requireAdmin, logoutAdminUser);

export default router;
