import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { createOTPSession, verifyOTPSession } from '../services/otpService';
import { requestOTPSchema, verifyOTPSchema } from '../utils/validation';

/**
 * POST /api/auth/otp/request
 * Request OTP code for phone number
 */
export const requestOTP = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = requestOTPSchema.parse(req.body);
    const { phoneNumber, countryCode } = validatedData;
    
    const result = await createOTPSession(phoneNumber, countryCode);
    
    res.status(200).json({
      success: true,
      message: 'OTP code sent successfully',
      sessionId: result.sessionId,
      expiresAt: result.expiresAt,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/auth/otp/verify
 * Verify OTP code
 */
export const verifyOTP = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = verifyOTPSchema.parse(req.body);
    const { phoneNumber, otpCode, sessionId } = validatedData;
    
    const result = await verifyOTPSession(phoneNumber, otpCode, sessionId);
    
    // Set session
    if (result.user) {
      req.session!.userId = result.user.id;
      req.session!.userRole = result.user.role || 'USER';
    }
    
    res.status(200).json({
      success: true,
      message: result.isNewUser ? 'Account created and verified successfully' : 'OTP verified successfully',
      user: result.user,
      isNewUser: result.isNewUser,
    });
  } catch (error) {
    next(error);
  }
};

