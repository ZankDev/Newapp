import { Router } from 'express';
import {
  getUserMessages,
  createMessage,
  getMessage,
  updateMessage,
  deleteMessage,
  moveMessage,
  addAttachment,
} from '../controllers/mobileMessageController';
import { requireJwtAuth } from '../middleware/jwtAuth';
import { apiRateLimiter } from '../middleware/rateLimiter';

const router = Router();

// All routes require JWT authentication and rate limiting
router.use(requireJwtAuth);
router.use(apiRateLimiter);

router.get('/user/messages', getUserMessages);
router.post('/user/messages', createMessage);
router.get('/user/messages/:id', getMessage);
router.put('/user/messages/:id', updateMessage);
router.delete('/user/messages/:id', deleteMessage);
router.put('/user/messages/:id/move', moveMessage);
router.post('/user/messages/:id/attachments', addAttachment);

export default router;

