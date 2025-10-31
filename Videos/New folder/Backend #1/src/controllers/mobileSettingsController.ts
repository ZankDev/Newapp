import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import prisma from '../config/database';

/**
 * GET /api/settings
 * Get app settings
 */
export const getSettings = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const settings = await prisma.appSetting.findMany({
      select: {
        key: true,
        value: true,
      },
    });

    // Transform to object format
    const settingsObj: Record<string, any> = {};
    settings.forEach(setting => {
      settingsObj[setting.key] = setting.value;
    });

    res.json({ settings: settingsObj });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/folder-colors
 * Get available folder colors
 */
export const getFolderColors = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const colors = await prisma.folderColor.findMany({
      select: {
        name: true,
        hexCode: true,
      },
    });

    const formattedColors = colors.map(color => ({
      name: color.name,
      hex: color.hexCode,
    }));

    res.json({ colors: formattedColors });
  } catch (error) {
    next(error);
  }
};


