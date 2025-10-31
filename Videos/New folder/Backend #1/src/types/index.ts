import { Request } from 'express';
import { User, UserRole } from '@prisma/client';

export interface AuthRequest extends Request {
  user?: User;
}

export interface RegisterInput {
  email?: string;
  phone?: string;
  password: string;
  firstName?: string;
  lastName?: string;
}

export interface LoginInput {
  email?: string;
  phone?: string;
  password: string;
}

export { User, UserRole };

