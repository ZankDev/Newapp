import { Router } from 'express';
import { getSettings, getFolderColors } from '../controllers/mobileSettingsController';
import { requireJwtAuth } from '../middleware/jwtAuth';
import { apiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// Settings endpoint is public
router.get('/settings', getSettings);

// Folder colors require auth and rate limiting
router.get('/folder-colors', requireJwtAuth, apiRateLimiter, getFolderColors);

export default router;


