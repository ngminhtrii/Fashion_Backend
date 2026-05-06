import { Router } from 'express';
import {
  getProfile, updateProfile,
  getAddresses, createAddress, updateAddress, deleteAddress,
  getWishlist, addToWishlist, removeFromWishlist,
  getMyReviews, createReview, updateReview, deleteReview, toggleLikeReview, getReviewableProducts,
} from '../controller/user.controller';
import { authenticate } from '../middleware/auth.middleware';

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

router.get('/reviews/my-reviews', getMyReviews);
router.get('/reviews/reviewable-products', getReviewableProducts);
router.post('/reviews', createReview);
router.put('/reviews/:id', updateReview);
router.delete('/reviews/:id', deleteReview);
router.post('/reviews/:id/like', toggleLikeReview);

export default router;
