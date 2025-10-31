import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { verifyToken, extractToken } from '../utils/jwt';
import prisma from '../config/database';

/**
 * JWT Authentication middleware for mobile app
 */
export const requireJwtAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    const token = extractToken(authHeader);

    if (!token) {
      res.status(401).json({ message: 'Unauthorized: Missing token' });
      return;
    }

    // Verify token
    const payload = verifyToken(token);

    // Get user from database
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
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
        backupContactName: true,
        backupContactPhone: true,
        backupContactCountry: true,
        subscriptionPlan: true,
        metadata: true,
        countryCode: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user || !user.isVerified) {
      res.status(401).json({ message: 'Unauthorized: Invalid user' });
      return;
    }

    req.user = user as any;
    next();
  } catch (error: any) {
    if (error.message === 'Invalid or expired token') {
      res.status(401).json({ message: 'Unauthorized: Invalid or expired token' });
      return;
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};


