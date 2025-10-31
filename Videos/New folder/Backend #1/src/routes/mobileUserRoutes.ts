import { Router } from 'express';
import { getUserProfile, updateUserProfile, getCurrentUser, getUserName, getUserLogo } from '../controllers/mobileUserController';
import { requireJwtAuth } from '../middleware/jwtAuth';
import { apiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// All routes require JWT authentication and rate limiting
router.use(requireJwtAuth);
router.use(apiRateLimiter);

// Quick endpoints (when mounted at /api/user)
router.get('/me', getCurrentUser);
router.get('/name', getUserName);
router.get('/logo', getUserLogo);

// User profile endpoints (when mounted at /api/users/:userId)
router.get('/:userId', getUserProfile);
router.put('/:userId', updateUserProfile);

export default router;


