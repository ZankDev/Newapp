import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
} from '../services/authService';

export const getUsers = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;

    const result = await getAllUsers(page, limit);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getUser = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id; // UUID string, not number
    const user = await getUserById(id);

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
};

export const updateUserById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id; // UUID string, not number
    const user = await updateUser(id, req.body);

    res.json({
      message: 'User updated successfully',
      user,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUserById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const id = req.params.id; // UUID string, not number
    await deleteUser(id);

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

