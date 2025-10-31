import jwt from 'jsonwebtoken';
import { config } from '../config/env';

export interface JWTPayload {
  userId: string;
  phoneE164?: string;
  role?: string;
}

/**
 * Generate JWT token for user
 */
export const generateToken = (payload: JWTPayload): string => {
  const tokenPayload = {
    userId: payload.userId,
    ...(payload.phoneE164 && { phoneE164: payload.phoneE164 }),
    ...(payload.role && { role: payload.role }),
  };
  
  const secret: string = config.jwtSecret;
  const expiresIn = config.jwtExpiresIn || '7d';
  
  // Use type assertion to satisfy jsonwebtoken types
  return jwt.sign(tokenPayload, secret, {
    expiresIn: expiresIn as any,
  } as jwt.SignOptions);
};

/**
 * Verify JWT token
 */
export const verifyToken = (token: string): JWTPayload => {
  try {
    return jwt.verify(token, config.jwtSecret) as JWTPayload;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

/**
 * Extract token from Authorization header
 */
export const extractToken = (authHeader?: string): string | null => {
  if (!authHeader) return null;
  
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }
  
  return parts[1];
};

