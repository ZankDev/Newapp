import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { createOTPSession, verifyOTPSession } from '../services/otpService';
import { loginOrRegisterSchema, verifyOtpMobileSchema } from '../utils/validation';
import { generateToken } from '../utils/jwt';
import prisma from '../config/database';
import { normalizePhoneNumber } from '../services/otpService';

/**
 * POST /api/auth/login-or-register
 * Start login or register flow, create OTP session
 */
export const loginOrRegister = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = loginOrRegisterSchema.parse(req.body);
    const { phoneNumber, countryCode, firstName, lastName } = validatedData;

    // Normalize phone number
    const phoneE164 = normalizePhoneNumber(phoneNumber, countryCode || '+972');
    const phoneDigits = phoneNumber.replace(/\D/g, '');

    // Check if user exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { phoneNumber: phoneDigits },
          { phoneE164 },
        ],
      },
    });

    const isNewUser = !existingUser;

    // If new user, create user record with minimal data (is_verified=false)
    // Create even if no firstName/lastName - lightweight registration
    if (isNewUser) {
      await prisma.user.create({
        data: {
          phoneNumber: phoneDigits,
          phoneE164,
          countryCode: countryCode || '+972',
          firstName: firstName || null,
          lastName: lastName || null,
          isVerified: false,
          registrationCompleted: false,
          role: 'USER',
        },
      });
    }

    // Create OTP session
    const { sessionId, expiresAt } = await createOTPSession(phoneNumber, countryCode || '+972');

    res.status(200).json({
      user: {
        id: existingUser?.id || 'pending',
        phoneNumber: phoneE164,
        registrationCompleted: existingUser?.registrationCompleted || false,
      },
      isNewUser,
      sessionId,
      requiresOtp: true,
      message: 'OTP sent',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/verify-otp
 * Verify OTP and return JWT token
 */
export const verifyOtpMobile = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = verifyOtpMobileSchema.parse(req.body);
    const { phoneNumber, otpCode, sessionId } = validatedData;

    // Verify OTP session
    const result = await verifyOTPSession(phoneNumber, otpCode, sessionId);

    if (!result.success || !result.user) {
      res.status(401).json({
        success: false,
        message: 'Invalid OTP code',
      });
      return;
    }

    // Generate JWT token
    const token = generateToken({
      userId: result.user.id,
      phoneE164: result.user.phoneE164 || undefined,
      role: result.user.role || undefined,
    });

    // Emit login event via Socket.IO if available (for admin dashboard)
    const io = (req.app as any).io;
    if (io) {
      try {
        const { emitToAdmins, getOnlineUsers } = await import('../services/socketService');
        emitToAdmins(io, 'user_login', {
          userId: result.user.id,
          user: {
            firstName: result.user.firstName,
            lastName: result.user.lastName,
            phoneNumber: result.user.phoneE164 || result.user.phoneNumber,
          },
          timestamp: new Date(),
        });
        
        // Update online users list
        emitToAdmins(io, 'online_users', getOnlineUsers());
      } catch (e) {
        // Socket service might not be available
        console.warn('Could not emit login event:', e);
      }
    }

    // Get subscription status
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: result.user.id,
        active: true,
      },
      include: {
        user: {
          select: {
            subscriptionPlan: true,
          },
        },
      },
    });

    const subscriptionStatus = result.user.subscriptionPlan || 'free';

    res.status(200).json({
      success: true,
      user: {
        id: result.user.id,
        firstName: result.user.firstName,
        lastName: result.user.lastName,
        registrationCompleted: result.user.registrationCompleted,
      },
      token,
      subscriptionStatus,
      message: 'Verified',
    });
  } catch (error: any) {
    // Map errors to appropriate HTTP status codes
    if (error.message.includes('Too many attempts')) {
      res.status(403).json({
        success: false,
        message: error.message,
      });
      return;
    }
    if (error.message.includes('Invalid') || error.message.includes('expired') || error.message.includes('already been used')) {
      res.status(401).json({
        success: false,
        message: error.message,
      });
      return;
    }
    if (error.message.includes('missing') || error.message.includes('required')) {
      res.status(400).json({
        success: false,
        message: error.message,
      });
      return;
    }
    next(error);
  }
};

