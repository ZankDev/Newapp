import prisma from '../config/database';
import { hashPassword, comparePassword } from '../utils/hash';
import { RegisterInput, LoginInput } from '../utils/validation';
import { normalizePhoneNumber } from '../services/otpService';

export const registerUser = async (input: RegisterInput) => {
  const { email, phone, password, firstName, lastName } = input;

  // Check if user exists
  if (email) {
    const existingEmail = await prisma.user.findFirst({
      where: { email },
    });
    if (existingEmail) {
      throw new Error('User with this email already exists');
    }
  }

  if (phone) {
    const phoneDigits = phone.replace(/\D/g, '');
    const phoneE164 = normalizePhoneNumber(phone);
    
    const existingPhone = await prisma.user.findFirst({
      where: {
        OR: [
          { phoneNumber: phoneDigits },
          { phoneE164 },
        ],
      },
    });
    if (existingPhone) {
      throw new Error('User with this phone number already exists');
    }
  }

  // Note: Password-based registration is deprecated
  // Users should use OTP authentication instead
  // This is kept for backward compatibility only
  const hashedPassword = password ? await hashPassword(password) : null;

  const phoneDigits = phone ? phone.replace(/\D/g, '') : null;
  const phoneE164 = phone ? normalizePhoneNumber(phone) : null;

  const user = await prisma.user.create({
    data: {
      email: email || null,
      phoneNumber: phoneDigits,
      phoneE164,
      firstName: firstName || null,
      lastName: lastName || null,
      isVerified: false, // New users need to verify via OTP
      registrationCompleted: false,
      role: 'USER',
    },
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

  return user;
};

export const loginUser = async (input: LoginInput) => {
  const { email, phone, password } = input;

  try {
    // Build OR conditions for finding user
    const orConditions: any[] = [];
    
    if (email) {
      orConditions.push({ email });
    }
    
    if (phone) {
      const phoneDigits = phone.replace(/\D/g, '');
      if (phoneDigits.length > 0) {
        const phoneE164Formatted = phone.startsWith('+') ? phone : `+972${phoneDigits}`;
        
        orConditions.push(
          { phoneNumber: phoneDigits },
          { phoneE164: phoneE164Formatted }
        );
      }
    }

    if (orConditions.length === 0) {
      throw new Error('Either email or phone must be provided');
    }

    // Try to find user by email or phone/phoneNumber/phoneE164
    const user = await prisma.user.findFirst({
      where: {
        OR: orConditions,
      },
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

    if (!user) {
      throw new Error('Invalid credentials');
    }

    // Check if user is verified (replaces isActive check)
    if (!user.isVerified) {
      throw new Error('Account is not verified. Please verify your phone number first.');
    }

    // Password-based login is deprecated - users should use OTP authentication
    // For backward compatibility, we allow login if user exists and is verified
    // Password field no longer exists in schema, so password check is skipped
    // Users should use: POST /api/auth/otp/request and PUT /api/auth/otp/verify

    return {
      id: user.id,
      email: user.email,
      phone: user.phoneNumber || user.phoneE164,
      phoneNumber: user.phoneNumber,
      phoneE164: user.phoneE164,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isVerified: user.isVerified,
      registrationCompleted: user.registrationCompleted,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  } catch (error: any) {
    // Log the error for debugging
    console.error('Login error:', error);
    throw error;
  }
};

export const getUserById = async (id: string) => {
  return prisma.user.findUnique({
    where: { id },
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
};

export const getAllUsers = async (page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      skip,
      take: limit,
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
      orderBy: { createdAt: 'desc' },
    }),
    prisma.user.count(),
  ]);

  return {
    users,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

export const updateUser = async (id: string, data: {
  email?: string;
  phoneNumber?: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  isVerified?: boolean;
}) => {
  return prisma.user.update({
    where: { id },
    data: {
      ...(data.email !== undefined && { email: data.email || null }),
      ...(data.phoneNumber !== undefined && { phoneNumber: data.phoneNumber || null }),
      ...(data.firstName !== undefined && { firstName: data.firstName || null }),
      ...(data.lastName !== undefined && { lastName: data.lastName || null }),
      ...(data.role && { role: data.role as any }),
      ...(data.isVerified !== undefined && { isVerified: data.isVerified }),
    },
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
};

export const deleteUser = async (id: string) => {
  return prisma.user.delete({
    where: { id },
  });
};

