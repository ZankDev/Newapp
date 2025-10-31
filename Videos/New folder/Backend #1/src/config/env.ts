import dotenv from 'dotenv';

dotenv.config();

// CRITICAL: Set DATABASE_URL from Railway variables BEFORE Prisma imports
// Railway provides MYSQL_URL, but Prisma expects DATABASE_URL
if (!process.env.DATABASE_URL) {
  if (process.env.MYSQL_URL) {
    process.env.DATABASE_URL = process.env.MYSQL_URL;
  } else if (process.env.MYSQL_PUBLIC_URL) {
    process.env.DATABASE_URL = process.env.MYSQL_PUBLIC_URL;
  }
}

// Railway uses MYSQL_URL, but Prisma expects DATABASE_URL
// Support both for compatibility
const getDatabaseUrl = (): string => {
  // Priority: DATABASE_URL > MYSQL_URL > MYSQL_PUBLIC_URL
  return process.env.DATABASE_URL 
    || process.env.MYSQL_URL 
    || process.env.MYSQL_PUBLIC_URL 
    || '';
};

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'change-this-secret',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  sessionSecret: process.env.SESSION_SECRET || 'change-this-session-secret',
  databaseUrl: getDatabaseUrl(),
  smsProviderUrl: process.env.SMS_PROVIDER_URL || 'https://laudable-happiness-production.up.railway.app/api/send',
  smsProviderKey: process.env.SMS_PROVIDER_KEY || '',
  otpExpiryMinutes: parseInt(process.env.OTP_EXPIRY_MINUTES || '5', 10),
  maxOtpAttempts: parseInt(process.env.MAX_OTP_ATTEMPTS || '5', 10),
};

