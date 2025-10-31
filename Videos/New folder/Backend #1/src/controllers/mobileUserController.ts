import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { updateUserProfileSchema } from '../utils/validation';
import prisma from '../config/database';

/**
 * GET /api/users/:userId
 * Get user profile
 */
export const getUserProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.params.userId;

    // Users can only access their own profile (unless admin)
    if (req.user?.id !== userId && req.user?.role !== 'ADMIN') {
      res.status(403).json({ message: 'Forbidden' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phoneNumber: true,
        phoneE164: true,
        countryCode: true,
        firstName: true,
        lastName: true,
        email: true,
        isVerified: true,
        registrationCompleted: true,
        backupContactName: true,
        backupContactPhone: true,
        backupContactCountry: true,
        subscriptionPlan: true,
        metadata: true,
      },
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Add logoUrl from metadata if available
    const logoUrl = (user.metadata as any)?.logoUrl || null;

    res.json({
      user: {
        ...user,
        logoUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/users/:userId
 * Update user profile
 */
export const updateUserProfile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = req.params.userId;

    // Users can only update their own profile (unless admin)
    if (req.user?.id !== userId && req.user?.role !== 'ADMIN') {
      res.status(403).json({ message: 'Forbidden' });
      return;
    }

    const validatedData = updateUserProfileSchema.parse(req.body);

    // Normalize backupContactPhone to E.164 if provided
    let normalizedBackupPhone = validatedData.backupContactPhone;
    if (validatedData.backupContactPhone && validatedData.backupContactCountry) {
      try {
        const { normalizePhoneNumber } = await import('../services/otpService');
        normalizedBackupPhone = normalizePhoneNumber(
          validatedData.backupContactPhone,
          validatedData.backupContactCountry
        );
      } catch (error) {
        // If normalization fails, keep original value
        console.warn('Failed to normalize backup contact phone:', error);
      }
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(validatedData.firstName !== undefined && { firstName: validatedData.firstName || null }),
        ...(validatedData.lastName !== undefined && { lastName: validatedData.lastName || null }),
        ...(validatedData.backupContactName !== undefined && { backupContactName: validatedData.backupContactName }),
        ...(validatedData.backupContactPhone !== undefined && { backupContactPhone: normalizedBackupPhone }),
        ...(validatedData.backupContactCountry !== undefined && { backupContactCountry: validatedData.backupContactCountry }),
        ...(validatedData.registrationCompleted !== undefined && { registrationCompleted: validatedData.registrationCompleted }),
      },
      select: {
        id: true,
        phoneNumber: true,
        phoneE164: true,
        countryCode: true,
        firstName: true,
        lastName: true,
        email: true,
        isVerified: true,
        registrationCompleted: true,
        backupContactName: true,
        backupContactPhone: true,
        backupContactCountry: true,
        subscriptionPlan: true,
        metadata: true,
      },
    });

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/user/me
 * Get authenticated user's profile (shortcut)
 */
export const getCurrentUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        phoneNumber: true,
        phoneE164: true,
        countryCode: true,
        firstName: true,
        lastName: true,
        email: true,
        isVerified: true,
        registrationCompleted: true,
        backupContactName: true,
        backupContactPhone: true,
        backupContactCountry: true,
        subscriptionPlan: true,
        metadata: true,
      },
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    // Add logoUrl from metadata if available
    const logoUrl = (user.metadata as any)?.logoUrl || null;

    res.json({
      user: {
        ...user,
        logoUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/user/name
 * Quick endpoint returning only user name
 */
export const getUserName = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    res.json({
      firstName: req.user.firstName || null,
      lastName: req.user.lastName || null,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/user/logo
 * Return user's logo/avatar URL (or 404 if none)
 */
export const getUserLogo = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        metadata: true,
      },
    });

    if (!user) {
      res.status(404).json({ message: 'User not found' });
      return;
    }

    const logoUrl = (user.metadata as any)?.logoUrl || null;

    if (!logoUrl) {
      res.status(404).json({ message: 'Logo not found' });
      return;
    }

    res.json({ logoUrl });
  } catch (error) {
    next(error);
  }
};


