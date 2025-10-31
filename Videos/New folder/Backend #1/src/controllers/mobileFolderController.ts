import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { createFolderSchema, updateFolderSchema } from '../utils/validation';
import prisma from '../config/database';

/**
 * GET /api/user/folders
 * Get all user folders
 */
export const getUserFolders = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const folders = await prisma.folder.findMany({
      where: { userId: req.user.id },
      include: {
        _count: {
          select: {
            messages: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formattedFolders = folders.map(folder => ({
      id: folder.id,
      name: folder.name,
      color: folder.color,
      icon: folder.icon,
      count: folder._count.messages,
      is_default: folder.isDefault,
    }));

    res.json({ folders: formattedFolders });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/user/folders
 * Create new folder
 */
export const createFolder = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const validatedData = createFolderSchema.parse(req.body);
    const { name, icon, color } = validatedData;

    // Check if folder with same name exists
    const existing = await prisma.folder.findFirst({
      where: {
        userId: req.user.id,
        name,
      },
    });

    if (existing) {
      res.status(400).json({ message: 'Folder with this name already exists' });
      return;
    }

    const folder = await prisma.folder.create({
      data: {
        userId: req.user.id,
        name,
        icon: icon || null,
        color: color || null,
        isDefault: false,
      },
    });

    res.json({
      folder: {
        id: folder.id,
        name: folder.name,
        color: folder.color,
        icon: folder.icon,
        count: 0,
        is_default: folder.isDefault,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/user/folders/:id
 * Update folder
 */
export const updateFolder = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const folderId = req.params.id;
    const validatedData = updateFolderSchema.parse(req.body);

    // Verify folder belongs to user
    const existing = await prisma.folder.findFirst({
      where: {
        id: folderId,
        userId: req.user.id,
      },
    });

    if (!existing) {
      res.status(404).json({ message: 'Folder not found' });
      return;
    }

    // If name is being updated, check for duplicates
    if (validatedData.name && validatedData.name !== existing.name) {
      const duplicate = await prisma.folder.findFirst({
        where: {
          userId: req.user.id,
          name: validatedData.name,
        },
      });

      if (duplicate) {
        res.status(400).json({ message: 'Folder with this name already exists' });
        return;
      }
    }

    const folder = await prisma.folder.update({
      where: { id: folderId },
      data: {
        ...(validatedData.name !== undefined && { name: validatedData.name }),
        ...(validatedData.icon !== undefined && { icon: validatedData.icon || null }),
        ...(validatedData.color !== undefined && { color: validatedData.color || null }),
      },
      include: {
        _count: {
          select: {
            messages: true,
          },
        },
      },
    });

    res.json({
      folder: {
        id: folder.id,
        name: folder.name,
        color: folder.color,
        icon: folder.icon,
        count: folder._count.messages,
        is_default: folder.isDefault,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/user/folders/:id
 * Delete folder
 */
export const deleteFolder = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const folderId = req.params.id;

    // Verify folder belongs to user
    const existing = await prisma.folder.findFirst({
      where: {
        id: folderId,
        userId: req.user.id,
      },
    });

    if (!existing) {
      res.status(404).json({ message: 'Folder not found' });
      return;
    }

    // Can't delete default folder
    if (existing.isDefault) {
      res.status(400).json({ message: 'Cannot delete default folder' });
      return;
    }

    // Move messages to default folder before deleting
    const defaultFolder = await prisma.folder.findFirst({
      where: {
        userId: req.user.id,
        isDefault: true,
      },
    });

    if (defaultFolder) {
      await prisma.message.updateMany({
        where: {
          folderId: folderId,
          userId: req.user.id,
        },
        data: {
          folderId: defaultFolder.id,
        },
      });
    } else {
      // If no default folder, remove folderId from messages
      await prisma.message.updateMany({
        where: {
          folderId: folderId,
          userId: req.user.id,
        },
        data: {
          folderId: null,
        },
      });
    }

    await prisma.folder.delete({
      where: { id: folderId },
    });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

