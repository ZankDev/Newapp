import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { registerUser, loginUser } from '../services/authService';
import { registerSchema, loginSchema } from '../utils/validation';

export const register = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const user = await registerUser(validatedData);

    req.session!.userId = user.id;
    req.session!.userRole = user.role || 'USER';

    res.status(201).json({
      message: 'User registered successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const user = await loginUser(validatedData);

    // Ensure session exists
    if (!req.session) {
      res.status(500).json({ error: 'Session initialization failed' });
      return;
    }

    req.session.userId = user.id;
    req.session.userRole = user.role || 'USER';

    // Emit login event via Socket.IO if available
    const io = (req.app as any).io;
    if (io) {
      // Notify admins about new login
      const { emitToAdmins, getOnlineUsers } = await import('../services/socketService');
      emitToAdmins(io, 'user_login', {
        userId: user.id,
        user: {
          firstName: user.firstName,
          lastName: user.lastName,
          phoneNumber: user.phoneNumber || user.phoneE164,
        },
        timestamp: new Date(),
      });
      
      // Update online users list
      emitToAdmins(io, 'online_users', getOnlineUsers());
    }

    res.json({
      message: 'Login successful',
      user,
    });
  } catch (error: any) {
    console.error('Login controller error:', error);
    // Provide more detailed error information
    if (error.message) {
      res.status(400).json({ 
        error: error.message,
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
      return;
    }
    next(error);
  }
};

export const logout = (req: AuthRequest, res: Response): void => {
  req.session?.destroy((err) => {
    if (err) {
      res.status(500).json({ error: 'Failed to logout' });
      return;
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logout successful' });
  });
};

export const getCurrentUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ error: 'Not authenticated' });
      return;
    }

    res.json({ user: req.user });
  } catch (error) {
    next(error);
  }
};

