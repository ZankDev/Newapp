import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import prisma from '../config/database';

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.session?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        phoneNumber: true,
        phoneE164: true,
        firstName: true,
        lastName: true,
        role: true,
        isVerified: true,
        registrationCompleted: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user || !user.isVerified) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    req.user = user as any;
    next();
  } catch (error) {
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const requireAdmin = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user || req.user.role !== 'ADMIN') {
    res.status(403).json({ error: 'Forbidden: Admin access required' });
    return;
  }
  next();
};

