import { Router } from 'express';
import {
  getPlans,
  getUserSubscription,
  updateUserSubscription,
  grantSubscription,
} from '../controllers/mobileSubscriptionController';
import { requireJwtAuth } from '../middleware/jwtAuth';
import { apiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// Plans endpoint is public
router.get('/plans', getPlans);

// User subscription endpoints require auth and rate limiting
router.get('/user/subscription', requireJwtAuth, apiRateLimiter, getUserSubscription);
router.put('/user/subscription', requireJwtAuth, apiRateLimiter, updateUserSubscription);

// Grant subscription requires admin (uses JWT auth which checks role)
router.post('/users/grant-subscription', requireJwtAuth, apiRateLimiter, grantSubscription);

export default router;

