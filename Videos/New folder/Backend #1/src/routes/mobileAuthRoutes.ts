import { Router } from 'express';
import { loginOrRegister, verifyOtpMobile } from '../controllers/mobileAuthController';
import { otpRateLimiter, otpVerifyRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// Mobile App Authentication Routes with rate limiting
router.post('/login-or-register', otpRateLimiter, loginOrRegister);
router.post('/verify-otp', otpVerifyRateLimiter, verifyOtpMobile);

export default router;

