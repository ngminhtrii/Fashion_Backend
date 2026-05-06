import { Router } from 'express';
import {
  register,
  verifyOtp,
  login,
  getMe,
  updateMe,
  deleteMe,
  logout,
  refreshToken,
  forgotPassword,
  resetPassword,
  changePassword,
  getSessions,
  revokeSession,
} from '../controller/auth.controller';
import { authenticate } from '../middleware/auth.middleware';

const router = Router();

router.post('/register', register);
router.post('/verify-otp', verifyOtp);
router.post('/login', login);
router.get('/me', authenticate, getMe);
router.patch('/me', authenticate, updateMe);
router.delete('/me', authenticate, deleteMe);
router.delete('/logout', logout);
router.post('/refresh-token', refreshToken);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/change-password', authenticate, changePassword);
router.get('/sessions', authenticate, getSessions);
router.delete('/sessions/:id', authenticate, revokeSession);

export default router;
