import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().min(10).optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
}).refine((data) => data.email || data.phone, {
  message: 'Either email or phone must be provided',
  path: ['email'],
});

export const loginSchema = z.object({
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().min(10).optional().or(z.literal('')),
  password: z.string().min(1, 'Password is required'),
}).refine((data) => data.email || data.phone, {
  message: 'Either email or phone must be provided',
  path: ['email'],
});

// OTP Schemas
export const requestOTPSchema = z.object({
  phoneNumber: z.string().min(10, 'Phone number must be at least 10 digits'),
  countryCode: z.string().optional().default('+972'),
});

export const verifyOTPSchema = z.object({
  phoneNumber: z.string().min(10, 'Phone number must be at least 10 digits'),
  otpCode: z.string().length(4, 'OTP code must be 4 digits').regex(/^\d{4}$/, 'OTP code must contain only digits'),
  sessionId: z.string().min(1, 'Session ID is required'),
});

// Mobile App Schemas
export const loginOrRegisterSchema = z.object({
  phoneNumber: z.string().min(10, 'Phone number must be at least 10 digits'),
  countryCode: z.string().optional().default('+972'),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
});

export const verifyOtpMobileSchema = z.object({
  phoneNumber: z.string().min(10, 'Phone number must be at least 10 digits'),
  otpCode: z.string().length(4, 'OTP code must be 4 digits').regex(/^\d{4}$/, 'OTP code must contain only digits'),
  sessionId: z.string().min(1, 'Session ID is required'),
});

export const updateUserProfileSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  backupContactName: z.string().nullable().optional(),
  backupContactPhone: z.string().nullable().optional(),
  backupContactCountry: z.string().nullable().optional(),
  registrationCompleted: z.boolean().optional(),
});

export const updateSubscriptionSchema = z.object({
  subscriptionPlan: z.string(),
  messagesLimit: z.number().int().positive(),
  subscriptionExpiry: z.string().datetime().optional(),
});

export const grantSubscriptionSchema = z.object({
  userId: z.string().uuid(),
  planId: z.string(),
  planName: z.string(),
});

export const createMessageSchema = z.object({
  type: z.enum(['TEXT', 'VIDEO', 'AUDIO', 'PHOTO', 'LETTER']),
  title: z.string().optional(),
  content: z.any().optional(), // JSON object
  recipient: z.string().optional(),
  scheduledAt: z.string().datetime().optional(),
  folderName: z.string().optional(),
});

export const updateMessageSchema = z.object({
  title: z.string().optional(),
  content: z.any().optional(),
  recipient: z.string().optional(),
  scheduledAt: z.string().datetime().optional(),
  status: z.enum(['DRAFT', 'SCHEDULED', 'SENT', 'CANCELLED']).optional(),
});

export const moveMessageSchema = z.object({
  folderName: z.string(),
});

export const createFolderSchema = z.object({
  name: z.string().min(1, 'Folder name is required'),
  icon: z.string().optional(),
  color: z.string().optional(),
});

export const updateFolderSchema = z.object({
  name: z.string().optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RequestOTPInput = z.infer<typeof requestOTPSchema>;
export type VerifyOTPInput = z.infer<typeof verifyOTPSchema>;
export type LoginOrRegisterInput = z.infer<typeof loginOrRegisterSchema>;
export type VerifyOtpMobileInput = z.infer<typeof verifyOtpMobileSchema>;
export type UpdateUserProfileInput = z.infer<typeof updateUserProfileSchema>;
export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;
export type GrantSubscriptionInput = z.infer<typeof grantSubscriptionSchema>;
export type CreateMessageInput = z.infer<typeof createMessageSchema>;
export type UpdateMessageInput = z.infer<typeof updateMessageSchema>;
export type MoveMessageInput = z.infer<typeof moveMessageSchema>;
export type CreateFolderInput = z.infer<typeof createFolderSchema>;
export type UpdateFolderInput = z.infer<typeof updateFolderSchema>;
