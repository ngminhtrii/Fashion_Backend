import { Router } from 'express';
import authRoutes from './auth.routes';
import userRoutes from './user.routes';
import imageRoutes from './image.routes';
import brandRoutes from './brand.routes';
import categoryRoutes from './category.routes';
import colorRoutes from './color.routes';
import sizeRoutes from './size.routes';
import productRoutes from './product.routes';
import variantRoutes from './variant.routes';
import cartRoutes from './cart.routes';
import orderRoutes from './order.routes';
import couponRoutes from './coupon.routes';
import reviewRoutes from './review.routes';
import wishlistRoutes from './wishlist.routes';
import dashboardRoutes from './dashboard.routes';
import { authenticate } from '../middleware/auth.middleware';
import { requireAdmin } from '../middleware/role.middleware';

const router = Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/images', imageRoutes);
router.use('/brands', brandRoutes);
router.use('/categories', categoryRoutes);
router.use('/colors', colorRoutes);
router.use('/sizes', sizeRoutes);
router.use('/products', productRoutes);
router.use('/admin/products', authenticate, requireAdmin, productRoutes);
router.use('/variants', variantRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/coupons', couponRoutes);
router.use('/reviews', reviewRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/admin/dashboard', dashboardRoutes);

export default router;
