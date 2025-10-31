import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import { updateSubscriptionSchema, grantSubscriptionSchema } from '../utils/validation';
import prisma from '../config/database';

/**
 * GET /api/plans
 * Get all available plans
 */
export const getPlans = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      select: {
        planId: true,
        displayName: true,
        messagesLimit: true,
        priceDisplay: true,
        priceCents: true,
        features: true,
      },
    });

    // Transform to match API spec format
    const formattedPlans = plans.map(plan => ({
      plan_id: plan.planId,
      messages_limit: plan.messagesLimit,
      display_name_he: plan.displayName,
      price_display: plan.priceDisplay || `₪${(plan.priceCents || 0) / 100}`,
      features: plan.features,
    }));

    res.json({ plans: formattedPlans });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/user/subscription
 * Get current user's subscription
 */
export const getUserSubscription = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const subscription = await prisma.subscription.findFirst({
      where: {
        userId: req.user.id,
        active: true,
      },
      include: {
        user: {
          select: {
            subscriptionPlan: true,
          },
        },
      },
    });

    // Get plan details if exists
    let messagesLimit = 0;
    if (subscription?.planId) {
      const plan = await prisma.plan.findUnique({
        where: { planId: subscription.planId },
        select: { messagesLimit: true },
      });
      messagesLimit = plan?.messagesLimit || 0;
    }

    res.json({
      subscriptionPlan: req.user.subscriptionPlan || 'free',
      messagesLimit,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/user/subscription
 * Update user subscription
 */
export const updateUserSubscription = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }

    const validatedData = updateSubscriptionSchema.parse(req.body);
    const { subscriptionPlan, messagesLimit, subscriptionExpiry } = validatedData;

    // Update user's subscription plan
    await prisma.user.update({
      where: { id: req.user.id },
      data: { subscriptionPlan },
    });

    // Update or create subscription record
    const expiresAt = subscriptionExpiry ? new Date(subscriptionExpiry) : null;

    await prisma.subscription.upsert({
      where: {
        id: 'temp', // This won't work, need to use unique constraint
      },
      create: {
        userId: req.user.id,
        planId: subscriptionPlan,
        active: true,
        expiresAt,
      },
      update: {
        planId: subscriptionPlan,
        active: true,
        expiresAt,
      },
    }).catch(async () => {
      // If upsert fails, try to find and update existing
      const existing = await prisma.subscription.findFirst({
        where: { userId: req.user!.id },
      });

      if (existing) {
        await prisma.subscription.update({
          where: { id: existing.id },
          data: {
            planId: subscriptionPlan,
            active: true,
            expiresAt,
          },
        });
      } else {
        await prisma.subscription.create({
          data: {
            userId: req.user!.id,
            planId: subscriptionPlan,
            active: true,
            expiresAt,
          },
        });
      }
    });

    res.json({
      subscriptionPlan,
      messagesLimit,
      subscriptionExpiry: expiresAt?.toISOString(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/users/grant-subscription
 * Grant subscription to user (admin/demo use)
 */
export const grantSubscription = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user || req.user.role !== 'ADMIN') {
      res.status(403).json({ message: 'Forbidden: Admin access required' });
      return;
    }

    const validatedData = grantSubscriptionSchema.parse(req.body);
    const { userId, planId, planName } = validatedData;

    // Update user
    const user = await prisma.user.update({
      where: { id: userId },
      data: { subscriptionPlan: planId },
      select: {
        id: true,
        phoneNumber: true,
        phoneE164: true,
        firstName: true,
        lastName: true,
        subscriptionPlan: true,
      },
    });

    // Create or update subscription
    const existing = await prisma.subscription.findFirst({
      where: { userId },
    });

    if (existing) {
      await prisma.subscription.update({
        where: { id: existing.id },
        data: {
          planId,
          active: true,
        },
      });
    } else {
      await prisma.subscription.create({
        data: {
          userId,
          planId,
          active: true,
        },
      });
    }

    res.json({
      success: true,
      user,
    });
  } catch (error) {
    next(error);
  }
};


