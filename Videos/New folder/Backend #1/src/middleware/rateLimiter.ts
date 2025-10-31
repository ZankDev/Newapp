import { Request, Response, NextFunction } from 'express';

// Simple in-memory rate limiter (for production, use Redis)
interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

/**
 * Rate limiter middleware
 */
export const rateLimiter = (
  windowMs: number = 60000, // 1 minute default
  maxRequests: number = 5,
  keyGenerator?: (req: Request) => string
) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const key = keyGenerator 
      ? keyGenerator(req) 
      : req.ip || 'unknown';

    const now = Date.now();
    const record = store[key];

    // Clean up expired records
    if (record && record.resetTime < now) {
      delete store[key];
    }

    const current = store[key];

    if (!current) {
      // First request
      store[key] = {
        count: 1,
        resetTime: now + windowMs,
      };
      next();
      return;
    }

    if (current.count >= maxRequests) {
      res.status(429).json({
        message: 'Too many requests. Please try again later.',
        retryAfter: Math.ceil((current.resetTime - now) / 1000),
      });
      return;
    }

    // Increment count
    current.count++;
    next();
  };
};

/**
 * OTP-specific rate limiter
 * - Max 3-5 attempts per session
 * - Resend limited to 1 per 30-120 seconds per phone
 */
export const otpRateLimiter = rateLimiter(30000, 1, (req) => {
  const phoneNumber = req.body?.phoneNumber || req.ip;
  return `otp:${phoneNumber}`;
});

/**
 * OTP verify rate limiter - max 5 attempts per session
 */
export const otpVerifyRateLimiter = rateLimiter(300000, 5, (req) => {
  const sessionId = req.body?.sessionId || req.ip;
  return `otp_verify:${sessionId}`;
});

/**
 * General API rate limiter - per IP
 */
export const apiRateLimiter = rateLimiter(60000, 100);
