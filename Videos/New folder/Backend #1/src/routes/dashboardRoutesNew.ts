import { Router, Response } from 'express';
import { AuthRequest } from '../types';
import { requireAuth, requireAdmin } from '../middleware/auth';
import prisma from '../config/database';

const router = Router();

router.use(requireAuth);
router.use(requireAdmin);

// Main Dashboard
router.get('/', async (req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({ 
      take: 10, 
      orderBy: { createdAt: 'desc' },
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
      }
    });

    // Safely try to get data from tables that might not exist
    let messages: any[] = [];
    let payments: any[] = [];
    let apiLogs: any[] = [];
    let lastOtp: any = null;

    try {
      messages = await prisma.message.findMany({ take: 10 });
    } catch (e: any) {
      // Table doesn't exist yet or error - silently continue
      if (process.env.NODE_ENV === 'development' && e?.code !== 'P2021') {
        // Only log non-table-not-found errors in dev
        console.error('Error fetching messages:', e?.message);
      }
    }

    try {
      payments = await prisma.payment.findMany({ 
        take: 5, 
        orderBy: { createdAt: 'desc' }, 
        include: { user: { select: { id: true, firstName: true, lastName: true, phoneNumber: true, phoneE164: true } } } 
      });
    } catch (e: any) {
      // Table doesn't exist yet or error - silently continue
      if (process.env.NODE_ENV === 'development' && e?.code !== 'P2021') {
        // Only log non-table-not-found errors in dev
        console.error('Error fetching payments:', e?.message);
      }
    }

    try {
      apiLogs = await prisma.apiLog.findMany({ take: 1, orderBy: { createdAt: 'desc' } });
    } catch (e: any) {
      // Table doesn't exist yet or error - silently continue
      if (process.env.NODE_ENV === 'development' && e?.code !== 'P2021') {
        // Only log non-table-not-found errors in dev
        console.error('Error fetching API logs:', e?.message);
      }
    }

    try {
      lastOtp = await prisma.otpSession.findFirst({
        where: { 
          consumed: false,
          expiresAt: { gt: new Date() }, // Only show non-expired OTPs
        },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          sessionId: true,
          phoneNumber: true,
          phoneE164: true,
          otpCodePlain: true, // Get plain code for admin viewing
          expiresAt: true,
          attempts: true,
          consumed: true,
          createdAt: true,
        }
      });
    } catch (e: any) {
      // Table doesn't exist yet or error - silently continue
      if (process.env.NODE_ENV === 'development' && e?.code !== 'P2021') {
        console.error('Error fetching OTP session:', e?.message);
      }
    }

    const totalUsers = await prisma.user.count();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const newUsersToday = await prisma.user.count({
      where: { createdAt: { gte: today } }
    });

    // Calculate weekly stats - last 7 days
    const weeklyUsersData: number[] = [];
    const weeklyMessagesData: number[] = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      
      const dayUsers = await prisma.user.count({
        where: {
          createdAt: {
            gte: date,
            lt: nextDate
          }
        }
      });
      
      weeklyUsersData.push(dayUsers);
      
      try {
        const dayMessages = await prisma.message.count({
          where: {
            createdAt: {
              gte: date,
              lt: nextDate
            }
          }
        });
        weeklyMessagesData.push(dayMessages);
      } catch (e: any) {
        // Silently continue - table might not exist
        weeklyMessagesData.push(0);
      }
    }

    // Calculate messages today
    let messagesToday = 0;
    try {
      messagesToday = await prisma.message.count({
        where: { createdAt: { gte: today } }
      });
    } catch (e: any) {
      // Silently continue
    }

    // Calculate revenue today
    let revenueToday = 0;
    try {
      const todayPayments = await prisma.payment.findMany({
        where: {
          createdAt: { gte: today },
          status: 'COMPLETED'
        }
      });
      revenueToday = todayPayments.reduce((sum, p) => sum + p.amount, 0);
    } catch (e: any) {
      // Silently continue
    }

    // Calculate API calls today
    let apiCallsToday = 0;
    try {
      apiCallsToday = await prisma.apiLog.count({
        where: { createdAt: { gte: today } }
      });
    } catch (e: any) {
      // Silently continue
    }

    // Calculate user distribution by subscription plan
    const userDistributionData: number[] = [0, 0, 0, 0]; // free, basic, premium, enterprise
    try {
      const freeUsers = await prisma.user.count({
        where: { subscriptionPlan: 'free' }
      });
      const basicUsers = await prisma.user.count({
        where: { subscriptionPlan: 'basic' }
      });
      const premiumUsers = await prisma.user.count({
        where: { subscriptionPlan: 'premium' }
      });
      const enterpriseUsers = await prisma.user.count({
        where: { subscriptionPlan: 'enterprise' }
      });
      
      userDistributionData[0] = freeUsers;
      userDistributionData[1] = basicUsers;
      userDistributionData[2] = premiumUsers;
      userDistributionData[3] = enterpriseUsers;
    } catch {
      // Use defaults if subscriptionPlan field doesn't exist
    }

    // Get online users count (via socket service if available)
    let onlineUsers: any[] = [];
    try {
      const { getOnlineUsers } = await import('../services/socketService');
      onlineUsers = getOnlineUsers();
    } catch (e) {
      // Socket service might not be initialized yet
      console.warn('Could not get online users:', e);
    }

    res.render('dashboard-new/index', {
      title: 'Dashboard',
      user: req.user,
      onlineUsers, // Pass online users to template
      stats: {
        totalUsers,
        newUsersToday,
        totalMessages: messages.length,
        messagesToday,
        totalRevenue: payments.reduce((sum, p) => sum + p.amount, 0),
        revenueToday,
        apiCalls: apiLogs.length,
        apiCallsToday,
      },
      lastOtp: lastOtp ? { 
        code: lastOtp.otpCodePlain || '****', // Show actual code for admin, fallback to **** if not available
        expiresAt: lastOtp.expiresAt,
        phoneNumber: lastOtp.phoneE164 || lastOtp.phoneNumber,
        attempts: lastOtp.attempts,
      } : null,
      recentUsers: users,
      recentPayments: payments,
      weeklyStats: {
        users: weeklyUsersData,
        messages: weeklyMessagesData,
      },
      userDistribution: userDistributionData,
    });
  } catch (error: any) {
    console.error('Dashboard error:', error);
    console.error('Dashboard error stack:', error?.stack);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load dashboard',
      error: process.env.NODE_ENV === 'development' ? error?.message : undefined,
    });
  }
});

// API Logs
router.get('/api-logs', async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      (async () => {
        try {
          return await prisma.apiLog.findMany({
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { user: { select: { id: true, firstName: true, lastName: true, phoneNumber: true, phoneE164: true } } },
          });
        } catch {
          return [];
        }
      })(),
      (async () => {
        try {
          return await prisma.apiLog.count();
        } catch {
          return 0;
        }
      })(),
    ]);

    const apiStats = {
      total,
      success: logs.filter(l => l.statusCode >= 200 && l.statusCode < 300).length,
      clientErrors: logs.filter(l => l.statusCode >= 400 && l.statusCode < 500).length,
      serverErrors: logs.filter(l => l.statusCode >= 500).length,
    };

    res.render('dashboard-new/api-logs', {
      title: 'API Logs',
      user: req.user,
      logs,
      apiStats,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('API Logs error:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load API logs',
    });
  }
});

// Users
router.get('/users', async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
          subscriptionPlan: true,
          createdAt: true,
          updatedAt: true,
        },
      }),
      prisma.user.count(),
    ]);

    const activeUsers = await prisma.user.count({ where: { isVerified: true } });
    const admins = await prisma.user.count({ where: { role: 'ADMIN' } });
    const premiumUsers = await prisma.user.count({ where: { subscriptionPlan: 'premium' } });
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const newToday = await prisma.user.count({
      where: { createdAt: { gte: today } }
    });

    res.render('dashboard-new/users', {
      title: 'Users',
      user: req.user,
      users,
      userStats: {
        total,
        active: activeUsers,
        admins,
        premium: premiumUsers,
        newToday,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Users error:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load users',
    });
  }
});

// API Reference
router.get('/api-reference', async (req: AuthRequest, res: Response) => {
  try {
    res.render('dashboard-new/api-reference', {
      title: 'API Reference',
      user: req.user,
    });
  } catch (error) {
    console.error('API Reference error:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load API reference',
    });
  }
});

// Payments
router.get('/payments', async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const skip = (page - 1) * limit;

    const [payments, total] = await Promise.all([
      (async () => {
        try {
          return await prisma.payment.findMany({
            skip,
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { 
              user: { 
                select: { 
                  id: true, 
                  firstName: true, 
                  lastName: true, 
                  phoneNumber: true,
                  phoneE164: true,
                } 
              } 
            },
          });
        } catch {
          return [];
        }
      })(),
      (async () => {
        try {
          return await prisma.payment.count();
        } catch {
          return 0;
        }
      })(),
    ]);

    const totalRevenue = payments.length > 0 ? payments.reduce((sum: number, p: any) => p.status === 'COMPLETED' ? sum + p.amount : sum, 0) : 0;
    const pendingRevenue = payments.length > 0 ? payments.reduce((sum: number, p: any) => p.status === 'PENDING' ? sum + p.amount : sum, 0) : 0;
    
    let monthlyRevenue = 0;
    try {
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthlyPayments = await prisma.payment.findMany({
        where: {
          createdAt: { gte: firstDayOfMonth },
          status: 'COMPLETED',
        },
      });
      monthlyRevenue = monthlyPayments.reduce((sum: number, p: any) => sum + p.amount, 0);
    } catch {
      // Table doesn't exist
    }

    res.render('dashboard-new/payments', {
      title: 'Payments',
      user: req.user,
      payments,
      paymentStats: {
        totalRevenue,
        monthlyRevenue,
        pendingRevenue,
        totalTransactions: total,
      },
      monthlyRevenue: [1200, 1900, 1500, 2500, 2200, 3000, 2800, 3200, 3500, 3800, 4000, 4200],
      paymentDistribution: [
        payments.filter((p: any) => p.status === 'COMPLETED').length,
        payments.filter((p: any) => p.status === 'PENDING').length,
        payments.filter((p: any) => p.status === 'FAILED').length,
        payments.filter((p: any) => p.status === 'REFUNDED').length,
      ],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Payments error:', error);
    res.status(500).render('error', {
      title: 'Error',
      message: 'Failed to load payments',
    });
  }
});

export default router;

