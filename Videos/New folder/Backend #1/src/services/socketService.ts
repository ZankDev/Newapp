import { Server as SocketIOServer } from 'socket.io';
import { Server as HTTPServer } from 'http';
import prisma from '../config/database';

// Store active users (userId -> { socketId, lastActivity })
const activeUsers = new Map<string, { socketId: string; lastActivity: Date; userInfo: any }>();

/**
 * Initialize Socket.IO server
 */
export const initializeSocketIO = (httpServer: HTTPServer): SocketIOServer => {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
    path: '/socket.io',
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Client connected: ${socket.id}`);

    // Handle user authentication via socket
    socket.on('authenticate', async (data: { userId: string }) => {
      try {
        const { userId } = data;
        
        // Verify user exists
        const user = await prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phoneNumber: true,
            phoneE164: true,
            email: true,
            role: true,
            createdAt: true,
          },
        });

        if (user) {
          // Store user as active
          activeUsers.set(userId, {
            socketId: socket.id,
            lastActivity: new Date(),
            userInfo: user,
          });

          // Join user to their own room
          socket.join(`user:${userId}`);
          
          // Join admin room if admin
          if (user.role === 'ADMIN') {
            socket.join('admin');
          }

          // Emit online users to admins
          io.to('admin').emit('online_users', getOnlineUsers());

          socket.emit('authenticated', { success: true, user });
          console.log(`✅ User authenticated: ${user.firstName} ${user.lastName} (${userId})`);
        }
      } catch (error) {
        console.error('Socket authentication error:', error);
        socket.emit('error', { message: 'Authentication failed' });
      }
    });

    // Handle ping/pong for keepalive
    socket.on('ping', () => {
      socket.emit('pong');
    });

    // Handle user activity update
    socket.on('activity', (data: { userId: string }) => {
      if (activeUsers.has(data.userId)) {
        const userData = activeUsers.get(data.userId)!;
        userData.lastActivity = new Date();
        // Update online users list for admins
        io.to('admin').emit('online_users', getOnlineUsers());
      }
    });

    // Handle disconnect
    socket.on('disconnect', () => {
      // Find and remove user
      for (const [userId, data] of activeUsers.entries()) {
        if (data.socketId === socket.id) {
          activeUsers.delete(userId);
          // Notify admins
          io.to('admin').emit('online_users', getOnlineUsers());
          console.log(`🔌 User disconnected: ${userId}`);
          break;
        }
      }
    });
  });

  return io;
};

/**
 * Get list of online users
 */
export const getOnlineUsers = (): Array<{ userId: string; userInfo: any; lastActivity: Date }> => {
  const now = new Date();
  const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);

  return Array.from(activeUsers.entries())
    .filter(([_, data]) => data.lastActivity > fiveMinutesAgo)
    .map(([userId, data]) => ({
      userId,
      userInfo: data.userInfo,
      lastActivity: data.lastActivity,
    }));
};

/**
 * Emit event to specific user
 */
export const emitToUser = (io: SocketIOServer, userId: string, event: string, data: any): void => {
  io.to(`user:${userId}`).emit(event, data);
};

/**
 * Emit event to all admins
 */
export const emitToAdmins = (io: SocketIOServer, event: string, data: any): void => {
  io.to('admin').emit(event, data);
};

/**
 * Broadcast event to all connected clients
 */
export const broadcast = (io: SocketIOServer, event: string, data: any): void => {
  io.emit(event, data);
};

