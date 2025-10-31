import prisma from '../config/database';
import crypto from 'crypto';
import https from 'https';
import { URL } from 'url';

import { config } from '../config/env';

// External WhatsApp/SMS API endpoint
const WHATSAPP_API_URL = config.smsProviderUrl;

/**
 * Normalize phone number to E.164 format
 */
export const normalizePhoneNumber = (phoneNumber: string, countryCode: string = '+972'): string => {
  // Remove all non-digit characters
  const digits = phoneNumber.replace(/\D/g, '');
  
  // If it already starts with country code, return as is
  if (phoneNumber.startsWith('+')) {
    return `+${digits}`;
  }
  
  // Remove leading 0 if present
  const cleanDigits = digits.startsWith('0') ? digits.substring(1) : digits;
  
  // Add country code
  return `${countryCode}${cleanDigits}`;
};

/**
 * Generate a 4-digit OTP code
 */
export const generateOTP = (): string => {
  return Math.floor(1000 + Math.random() * 9000).toString();
};

/**
 * Hash OTP code for storage
 */
export const hashOTP = (otp: string): string => {
  return crypto.createHash('sha256').update(otp).digest('hex');
};

/**
 * Verify OTP code against hash
 */
export const verifyOTP = (otp: string, hash: string): boolean => {
  const computedHash = hashOTP(otp);
  return crypto.timingSafeEqual(
    Buffer.from(computedHash),
    Buffer.from(hash)
  );
};

/**
 * Send OTP via SMS/WhatsApp API with retry logic
 */
export const sendOTPViaWhatsApp = async (
  phoneNumber: string,
  otpCode: string,
  retries: number = 3
): Promise<void> => {
  const smsUrl = process.env.SMS_PROVIDER_URL || WHATSAPP_API_URL;
  const message = `קוד האימות שלך הוא: ${otpCode}`;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      await new Promise<void>((resolve, reject) => {
        const url = new URL(smsUrl);
        const payload = JSON.stringify({
          phone: phoneNumber,
          message,
        });

        const options = {
          hostname: url.hostname,
          port: url.port || 443,
          path: url.pathname,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Content-Length': Buffer.byteLength(payload),
            ...(process.env.SMS_PROVIDER_KEY && {
              'Authorization': `Bearer ${process.env.SMS_PROVIDER_KEY}`,
            }),
          },
          timeout: 10000, // 10 second timeout
        };

        const req = https.request(options, (res) => {
          let data = '';

          res.on('data', (chunk) => {
            data += chunk;
          });

          res.on('end', () => {
            if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
              // Log success (without OTP code)
              console.log(`OTP sent successfully to ${phoneNumber} (attempt ${attempt})`);
              resolve();
            } else {
              reject(new Error(`SMS API error: ${res.statusCode} - ${data.substring(0, 100)}`));
            }
          });
        });

        req.on('error', (error) => {
          console.error(`Error sending OTP (attempt ${attempt}):`, error.message);
          reject(error);
        });

        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Request timeout'));
        });

        req.write(payload);
        req.end();
      });

      // Success - return immediately
      return;
    } catch (error: any) {
      const isLastAttempt = attempt === retries;
      
      if (isLastAttempt) {
        // Log final failure
        console.error(`Failed to send OTP after ${retries} attempts:`, error.message);
        throw new Error('Failed to send OTP. Please try again later.');
      }

      // Exponential backoff: wait 1s, 2s, 4s
      const backoffMs = Math.pow(2, attempt - 1) * 1000;
      console.log(`Retrying OTP send in ${backoffMs}ms... (attempt ${attempt + 1}/${retries})`);
      await new Promise(resolve => setTimeout(resolve, backoffMs));
    }
  }
};

/**
 * Create OTP session and send code
 */
export const createOTPSession = async (
  phoneNumber: string,
  countryCode: string = '+972'
): Promise<{ sessionId: string; expiresAt: Date }> => {
  // Normalize phone number
  const phoneE164 = normalizePhoneNumber(phoneNumber, countryCode);
  
  // Generate OTP
  const otpCode = generateOTP();
  const otpHash = hashOTP(otpCode);
  
  // Create expiration (configurable, default 5 minutes)
  const expiresAt = new Date();
  expiresAt.setMinutes(expiresAt.getMinutes() + (config.otpExpiryMinutes || 5));
  
  // Generate unique session ID
  const sessionId = `otp_${crypto.randomBytes(16).toString('hex')}`;
  
  // Check for existing user
  const user = await prisma.user.findFirst({
    where: {
      OR: [
        { phoneNumber: phoneNumber.replace(/\D/g, '') },
        { phoneE164 },
      ],
    },
  });
  
  // Create OTP session
  const otpSession = await prisma.otpSession.create({
    data: {
      sessionId,
      phoneNumber: phoneNumber.replace(/\D/g, ''),
      phoneE164,
      otpCodeHash: otpHash,
      otpCodePlain: otpCode, // Store plain code for admin dashboard (temporary)
      expiresAt,
      attempts: 0,
      consumed: false,
      userId: user?.id || null,
    },
  });
  
  // Send OTP via WhatsApp
  await sendOTPViaWhatsApp(phoneE164, otpCode);
  
  return {
    sessionId: otpSession.sessionId,
    expiresAt: otpSession.expiresAt,
  };
};

/**
 * Verify OTP code
 */
export const verifyOTPSession = async (
  phoneNumber: string,
  otpCode: string,
  sessionId: string
): Promise<{ success: boolean; user?: any; isNewUser?: boolean }> => {
  // Normalize phone number
  const phoneE164 = normalizePhoneNumber(phoneNumber);
  
  // Find OTP session
  const otpSession = await prisma.otpSession.findUnique({
    where: { sessionId },
    include: { user: true },
  });
  
  if (!otpSession) {
    throw new Error('Invalid session ID');
  }
  
  // Check if already consumed
  if (otpSession.consumed) {
    throw new Error('OTP code has already been used');
  }
  
  // Check expiration
  if (new Date() > otpSession.expiresAt) {
    throw new Error('OTP code has expired');
  }
  
  // Check attempts against configurable max
  const maxAttempts = config.maxOtpAttempts || 5;
  if (otpSession.attempts >= maxAttempts) {
    throw new Error('Too many attempts. Please request a new OTP code.');
  }
  
  // Verify OTP code using timing-safe comparison
  const isValid = verifyOTP(otpCode, otpSession.otpCodeHash);
  
  // Increment attempts BEFORE checking validity (for security logging)
  await prisma.otpSession.update({
    where: { sessionId },
    data: { attempts: otpSession.attempts + 1 },
  });
  
  if (!isValid) {
    // Check if this was the last attempt
    if (otpSession.attempts + 1 >= maxAttempts) {
      throw new Error('Too many attempts. Please request a new OTP code.');
    }
    throw new Error('Invalid OTP code');
  }
  
  // Mark as consumed and clear plain code for security
  await prisma.otpSession.update({
    where: { sessionId },
    data: { 
      consumed: true,
      otpCodePlain: null, // Clear plain code after use for security
    },
  });
  
  // Check if user exists
  let user = otpSession.user;
  const isNewUser = !user;
  
  // If new user, create user account
  if (!user) {
    user = await prisma.user.create({
      data: {
        phoneNumber: phoneNumber.replace(/\D/g, ''),
        phoneE164,
        countryCode: '+972',
        isVerified: true,
        registrationCompleted: false,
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
        role: true,
        backupContactName: true,
        backupContactPhone: true,
        backupContactCountry: true,
        subscriptionPlan: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  } else {
    // Update existing user as verified and check if registration is complete
    const profileComplete = !!(user.firstName && user.lastName);
    
    user = await prisma.user.update({
      where: { id: user.id },
      data: { 
        isVerified: true,
        // Mark registrationCompleted=true if profile is complete
        registrationCompleted: profileComplete || user.registrationCompleted,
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
        role: true,
        backupContactName: true,
        backupContactPhone: true,
        backupContactCountry: true,
        subscriptionPlan: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
  
  return {
    success: true,
    user,
    isNewUser,
  };
};

