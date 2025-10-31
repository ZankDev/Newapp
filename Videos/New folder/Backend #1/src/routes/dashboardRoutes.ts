import { Router, Response } from 'express';
import { AuthRequest } from '../types';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { getAllUsers } from '../services/authService';

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const result = await getAllUsers(page, limit);

    res.render('dashboard/index', {
      title: 'Admin Dashboard',
      user: req.user,
      users: result.users,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load dashboard',
    });
  }
});

router.get('/users', async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const result = await getAllUsers(page, limit);

    res.render('dashboard/users', {
      title: 'User Management',
      user: req.user,
      users: result.users,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load users',
    });
  }
});

export default router;

