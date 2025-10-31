import { Router } from 'express';
import {
  getUserFolders,
  createFolder,
  updateFolder,
  deleteFolder,
} from '../controllers/mobileFolderController';
import { requireJwtAuth } from '../middleware/jwtAuth';
import { apiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// All routes require JWT authentication and rate limiting
router.use(requireJwtAuth);
router.use(apiRateLimiter);

router.get('/user/folders', getUserFolders);
router.post('/user/folders', createFolder);
router.put('/user/folders/:id', updateFolder);
router.delete('/user/folders/:id', deleteFolder);

export default router;


