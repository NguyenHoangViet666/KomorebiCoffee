import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createReviewSchema } from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { requireAuth } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';

export const reviewsRouter = Router();

const reviewLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many review submissions. Please wait a moment.',
      },
    });
  },
});

async function userHasCompletedPurchase(userId: string, menuItemId: string): Promise<boolean> {
  const found = await prisma.order.findFirst({
    where: {
      userId,
      status: 'COMPLETED',
      items: { some: { menuItemId } },
    },
    select: { id: true },
  });
  return Boolean(found);
}

reviewsRouter.get('/menu/items/:id/reviews', async (req, res, next) => {
  try {
    const menuItemId = req.params.id!;
    const item = await prisma.menuItem.findUnique({
      where: { id: menuItemId },
      select: { id: true },
    });
    if (!item) {
      throw new AppError(404, 'MENU_ITEM_NOT_FOUND', 'Menu item not found');
    }

    const reviews = await prisma.review.findMany({
      where: { menuItemId },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: {
        user: { select: { id: true, name: true } },
      },
    });

    const totalCount = reviews.length;
    const averageRating =
      totalCount > 0
        ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / totalCount) * 10) / 10
        : 0;

    let canReview = false;
    let hasReviewed = false;
    if (req.user) {
      hasReviewed = reviews.some((r) => r.userId === req.user!.id);
      canReview = await userHasCompletedPurchase(req.user.id, menuItemId);
    }

    res.json({
      averageRating,
      totalCount,
      canReview,
      hasReviewed,
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        authorName: r.user.name,
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
});

reviewsRouter.post('/menu/items/:id/reviews', requireAuth, reviewLimiter, async (req, res, next) => {
  try {
    const menuItemId = req.params.id!;
    const input = createReviewSchema.parse(req.body);

    const item = await prisma.menuItem.findUnique({
      where: { id: menuItemId },
      select: { id: true },
    });
    if (!item) {
      throw new AppError(404, 'MENU_ITEM_NOT_FOUND', 'Menu item not found');
    }

    const eligible = await userHasCompletedPurchase(req.user!.id, menuItemId);
    if (!eligible) {
      throw new AppError(
        403,
        'REVIEW_REQUIRES_COMPLETED_ORDER',
        'Only guests with a completed order containing this item may leave a review',
      );
    }

    const saved = await prisma.review.upsert({
      where: {
        userId_menuItemId: {
          userId: req.user!.id,
          menuItemId,
        },
      },
      update: {
        rating: input.rating,
        comment: input.comment,
      },
      create: {
        userId: req.user!.id,
        menuItemId,
        rating: input.rating,
        comment: input.comment,
      },
      include: {
        user: { select: { name: true } },
      },
    });

    res.status(201).json({
      review: {
        id: saved.id,
        rating: saved.rating,
        comment: saved.comment,
        authorName: saved.user.name,
        createdAt: saved.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});
