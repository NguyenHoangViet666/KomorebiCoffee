import { Router } from 'express';
import { z } from 'zod';
import { vnPhoneSchema } from '@komorebi/shared';
import { hashPassword, sanitizeUser } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';
import { requireRole } from '../middleware/auth.js';
import { AppError } from '../middleware/error.js';

export const adminStaffRouter = Router();

// ★ Strictly ADMIN-only per spec 5.6 & 9
adminStaffRouter.use('/staff', requireRole('ADMIN'));

const createStaffSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(8).max(72),
  name: z.string().trim().min(1).max(100),
  phone: vnPhoneSchema.optional().or(z.literal('')).transform((v) => (v === '' ? undefined : v)),
  role: z.enum(['STAFF', 'ADMIN']).default('STAFF'),
});

const patchStaffSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  phone: vnPhoneSchema.optional().or(z.literal('')).transform((v) => (v === '' ? null : v)),
  role: z.enum(['STAFF', 'ADMIN']).optional(),
  isActive: z.boolean().optional(),
  password: z.string().min(8).max(72).optional(),
});

adminStaffRouter.get('/staff', async (_req, res, next) => {
  try {
    const staff = await prisma.user.findMany({
      where: { role: { in: ['STAFF', 'ADMIN'] } },
      orderBy: [{ role: 'desc' }, { createdAt: 'asc' }],
    });
    res.json({ staff: staff.map(sanitizeUser) });
  } catch (err) {
    next(err);
  }
});

adminStaffRouter.post('/staff', async (req, res, next) => {
  try {
    const data = createStaffSchema.parse(req.body);
    const email = data.email.toLowerCase();

    const exists = await prisma.user.findUnique({ where: { email } });
    if (exists) {
      throw new AppError(409, 'EMAIL_EXISTS', 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(data.password);
    const created = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: data.name,
        phone: data.phone ?? null,
        role: data.role,
        isActive: true,
        locale: 'vi',
      },
    });

    res.status(201).json({ staff: sanitizeUser(created) });
  } catch (err) {
    next(err);
  }
});

adminStaffRouter.patch('/staff/:id', async (req, res, next) => {
  try {
    const data = patchStaffSchema.parse(req.body);
    const targetId = req.params.id;

    if (targetId === req.user!.id && data.isActive === false) {
      throw new AppError(400, 'CANNOT_LOCK_SELF', 'You cannot deactivate your own admin account');
    }

    const existing = await prisma.user.findUnique({ where: { id: targetId } });
    if (!existing || existing.role === 'CUSTOMER') {
      throw new AppError(404, 'STAFF_NOT_FOUND', 'Staff account not found');
    }

    const passwordHash = data.password ? await hashPassword(data.password) : undefined;
    const updated = await prisma.user.update({
      where: { id: targetId },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.phone !== undefined ? { phone: data.phone } : {}),
        ...(data.role !== undefined ? { role: data.role } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    res.json({ staff: sanitizeUser(updated) });
  } catch (err) {
    next(err);
  }
});
