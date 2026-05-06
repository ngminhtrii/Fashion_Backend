import { Router } from 'express';
import { uploadAvatar as uploadAvatarController, deleteAvatar } from '../controller/image.controller';
import { authenticate } from '../middleware/auth.middleware';
import { uploadAvatar } from '../config/cloudinary';

const router = Router();

router.use(authenticate);

router.post('/avatar', uploadAvatar.single('avatar'), uploadAvatarController);
router.delete('/avatar', deleteAvatar);

export default router;
