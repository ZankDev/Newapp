import { Router } from 'express';
import {
  getUsers,
  getUser,
  updateUserById,
  deleteUserById,
} from '../controllers/userController';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

router.get('/', getUsers);
router.get('/:id', getUser);
router.put('/:id', updateUserById);
router.delete('/:id', deleteUserById);

export default router;

