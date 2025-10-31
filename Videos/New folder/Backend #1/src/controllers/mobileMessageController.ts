import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { createMessageSchema, updateMessageSchema, moveMessageSchema } from '../utils/validation';
import prisma from '../config/database';

/**
 * GET /api/user/messages
 * Get all user's messages
 */
export const getUserMessages = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    // Parse pagination params
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;

    // Get total count for pagination
    const total = await prisma.message.count({
      where: { userId: req.user.id },
    });

    // Get messages with pagination
    const messages = await prisma.message.findMany({
      where: { userId: req.user.id },
      include: {
        folder: {
          select: {
            name: true,
          },
        },
        attachments: {
          select: {
            id: true,
            url: true,
            filename: true,
            contentType: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    // Transform to match API spec format
    const formattedMessages = messages.map(msg => ({
      id: msg.id,
      title: msg.title,
      type: msg.type.toLowerCase(),
      status: msg.status.toLowerCase(),
      recipient: msg.recipient,
      scheduled_date: msg.scheduledAt?.toISOString(),
      folder: msg.folder?.name || 'כללי',
      attachments: msg.attachments,
      created_at: msg.createdAt.toISOString(),
    }));

    res.json({
      messages: formattedMessages,
      total,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/user/messages
 * Create a new message
 */
export const createMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    // Check subscription plan limits before allowing creation
    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: req.user.id,
        active: true,
      },
    });

    // Get plan details
    const planId = subscription?.planId || req.user.subscriptionPlan || 'free';
    const plan = await prisma.plan.findUnique({
      where: { planId },
      select: { messagesLimit: true },
    }).catch(() => null);

    const messagesLimit = plan?.messagesLimit || 0;

    // Count user's active messages (DRAFT or SCHEDULED - only count unsent messages)
    const activeMessagesCount = await prisma.message.count({
      where: {
        userId: req.user.id,
        status: {
          in: ['DRAFT', 'SCHEDULED'],
        },
      },
    });

    // Check if limit exceeded (only enforce if plan has a limit)
    if (messagesLimit > 0 && activeMessagesCount >= messagesLimit) {
      res.status(403).json({
        message: `Plan limit exceeded. Your plan allows ${messagesLimit} active messages. Please upgrade your plan or delete existing messages.`,
      });
      return;
    }

    const validatedData = createMessageSchema.parse(req.body);
    const { type, title, content, recipient, scheduledAt, folderName } = validatedData;

    // Find or create folder if folderName provided
    let folderId: string | null = null;
    if (folderName) {
      const folder = await prisma.folder.findFirst({
        where: {
          userId: req.user.id,
          name: folderName,
        },
      });

      if (folder) {
        folderId = folder.id;
      } else {
        // Create folder if doesn't exist
        const newFolder = await prisma.folder.create({
          data: {
            userId: req.user.id,
            name: folderName,
          },
        });
        folderId = newFolder.id;
      }
    }

    const message = await prisma.message.create({
      data: {
        userId: req.user.id,
        type: type.toUpperCase() as any,
        title: title || null,
        content: content || null,
        recipient: recipient || null,
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        folderId,
        status: 'DRAFT',
      },
      include: {
        folder: {
          select: {
            name: true,
          },
        },
        attachments: true,
      },
    });

    res.json({
      success: true,
      message: {
        id: message.id,
        title: message.title,
        type: message.type.toLowerCase(),
        status: message.status.toLowerCase(),
        recipient: message.recipient,
        scheduled_date: message.scheduledAt?.toISOString(),
        folder: message.folder?.name || 'כללי',
        attachments: message.attachments,
        created_at: message.createdAt.toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/user/messages/:id
 * Get single message
 */
export const getMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const messageId = req.params.id;

    const message = await prisma.message.findFirst({
      where: {
        id: messageId,
        userId: req.user.id,
      },
      include: {
        folder: {
          select: {
            name: true,
          },
        },
        attachments: true,
      },
    });

    if (!message) {
      res.status(404).json({ message: 'Message not found' });
      return;
    }

    res.json({
      message: {
        id: message.id,
        title: message.title,
        type: message.type.toLowerCase(),
        status: message.status.toLowerCase(),
        recipient: message.recipient,
        scheduled_date: message.scheduledAt?.toISOString(),
        folder: message.folder?.name || 'כללי',
        attachments: message.attachments,
        created_at: message.createdAt.toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/user/messages/:id
 * Update message
 */
export const updateMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const messageId = req.params.id;
    const validatedData = updateMessageSchema.parse(req.body);

    // Verify message belongs to user
    const existing = await prisma.message.findFirst({
      where: {
        id: messageId,
        userId: req.user.id,
      },
    });

    if (!existing) {
      res.status(404).json({ message: 'Message not found' });
      return;
    }

    const message = await prisma.message.update({
      where: { id: messageId },
      data: {
        ...(validatedData.title !== undefined && { title: validatedData.title || null }),
        ...(validatedData.content !== undefined && { content: validatedData.content || null }),
        ...(validatedData.recipient !== undefined && { recipient: validatedData.recipient || null }),
        ...(validatedData.scheduledAt !== undefined && { scheduledAt: validatedData.scheduledAt ? new Date(validatedData.scheduledAt) : null }),
        ...(validatedData.status !== undefined && { status: validatedData.status.toUpperCase() as any }),
      },
      include: {
        folder: {
          select: {
            name: true,
          },
        },
        attachments: true,
      },
    });

    res.json({
      success: true,
      message: {
        id: message.id,
        title: message.title,
        type: message.type.toLowerCase(),
        status: message.status.toLowerCase(),
        recipient: message.recipient,
        scheduled_date: message.scheduledAt?.toISOString(),
        folder: message.folder?.name || 'כללי',
        attachments: message.attachments,
        created_at: message.createdAt.toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/user/messages/:id
 * Delete message
 */
export const deleteMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const messageId = req.params.id;

    // Verify message belongs to user
    const existing = await prisma.message.findFirst({
      where: {
        id: messageId,
        userId: req.user.id,
      },
    });

    if (!existing) {
      res.status(404).json({ message: 'Message not found' });
      return;
    }

    await prisma.message.delete({
      where: { id: messageId },
    });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/user/messages/:id/move
 * Move message to folder
 */
export const moveMessage = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const messageId = req.params.id;
    const validatedData = moveMessageSchema.parse(req.body);
    const { folderName } = validatedData;

    // Verify message belongs to user
    const existing = await prisma.message.findFirst({
      where: {
        id: messageId,
        userId: req.user.id,
      },
    });

    if (!existing) {
      res.status(404).json({ message: 'Message not found' });
      return;
    }

    // Find or create folder
    let folder = await prisma.folder.findFirst({
      where: {
        userId: req.user.id,
        name: folderName,
      },
    });

    if (!folder) {
      folder = await prisma.folder.create({
        data: {
          userId: req.user.id,
          name: folderName,
        },
      });
    }

    await prisma.message.update({
      where: { id: messageId },
      data: { folderId: folder.id },
    });

    res.json({ success: true });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/user/messages/:id/attachments
 * Add attachment to message
 */
export const addAttachment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const messageId = req.params.id;
    const { url, filename, contentType, sizeBytes } = req.body;

    // Verify message belongs to user
    const existing = await prisma.message.findFirst({
      where: {
        id: messageId,
        userId: req.user.id,
      },
    });

    if (!existing) {
      res.status(404).json({ message: 'Message not found' });
      return;
    }

    const attachment = await prisma.attachment.create({
      data: {
        messageId,
        userId: req.user.id,
        url,
        filename: filename || null,
        contentType: contentType || null,
        sizeBytes: sizeBytes ? BigInt(sizeBytes) : null,
      },
    });

    // Update message attachments count
    await prisma.message.update({
      where: { id: messageId },
      data: {
        attachmentsCount: {
          increment: 1,
        },
      },
    });

    res.json({
      success: true,
      attachment: {
        id: attachment.id,
        url: attachment.url,
        filename: attachment.filename,
        contentType: attachment.contentType,
      },
    });
  } catch (error) {
    next(error);
  }
};

