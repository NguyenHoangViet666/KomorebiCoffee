import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { attachUser } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';
import { authRouter } from './routes/auth.js';
import { publicRouter } from './routes/public.js';
import { ordersRouter } from './routes/orders.js';
import { tablesRouter } from './routes/tables.js';
import { reservationsRouter } from './routes/reservations.js';
import { meRouter } from './routes/me.js';
import { vouchersRouter } from './routes/vouchers.js';
import { reviewsRouter } from './routes/reviews.js';
import { adminRouter } from './routes/admin.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: env.WEB_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    }),
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  // Ensure upload directory exists and serve static uploads
  fs.mkdirSync(env.UPLOAD_DIR, { recursive: true });
  app.use('/uploads', express.static(env.UPLOAD_DIR));

  app.get('/api/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      res.json({
        status: 'ok',
        db: 'ok',
        service: 'komorebi-api',
        timestamp: new Date().toISOString(),
      });
    } catch {
      res.status(503).json({
        status: 'degraded',
        db: 'error',
        service: 'komorebi-api',
        timestamp: new Date().toISOString(),
      });
    }
  });

  app.use(attachUser);

  app.use('/api/auth', authRouter);
  app.use('/api/me', meRouter);
  app.use('/api', publicRouter);
  app.use('/api', vouchersRouter);
  app.use('/api', reviewsRouter);
  app.use('/api', ordersRouter);
  app.use('/api', tablesRouter);
  app.use('/api', reservationsRouter);
  app.use('/api/admin', adminRouter);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'Endpoint not found',
      },
    });
  });

  app.use(errorHandler);

  return app;
}
