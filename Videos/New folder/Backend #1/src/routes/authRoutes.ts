import { Router } from 'express';
import {
  register,
  login,
  logout,
  getCurrentUser,
} from '../controllers/authController';
import { requestOTP, verifyOTP } from '../controllers/otpController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// OTP Routes
router.post('/otp/request', requestOTP);
router.put('/otp/verify', verifyOTP);

// Legacy Auth Routes
router.post('/register', register);
router.post('/login', login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getCurrentUser);

export default router;

