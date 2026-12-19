import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import {
  createReservationSchema,
  DEFAULT_RESERVATION_DURATION_MIN,
  RESERVATION_STATUSES,
} from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { getVietnamClock } from '../lib/settings.js';
import { emitReservationEvent } from '../lib/socket.js';
import { AppError } from '../middleware/error.js';
import {
  findBestFreeTable,
  findTableConflict,
  getDateBoundsVn,
  parseVnDateTime,
} from './reservations.js';

export const adminReservationsRouter = Router();

adminReservationsRouter.get('/reservations', async (req, res, next) => {
  try {
    const dateStr =
      typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : getVietnamClock().dateStr;

    const { dayStart, dayEnd } = getDateBoundsVn(dateStr);

    const [reservations, tables] = await Promise.all([
      prisma.reservation.findMany({
        where: { startAt: { gte: dayStart, lt: dayEnd } },
        orderBy: { startAt: 'asc' },
        include: {
          table: { select: { id: true, code: true, name: true, seats: true, area: true } },
        },
      }),
      prisma.diningTable.findMany({
        where: { isActive: true },
        orderBy: { code: 'asc' },
        select: { id: true, code: true, name: true, seats: true, area: true },
      }),
    ]);

    res.json({ date: dateStr, reservations, tables });
  } catch (err) {
    next(err);
  }
});

const adminCreateResSchema = createReservationSchema.extend({
  tableId: z.string().nullable().optional(),
  durationMin: z.number().int().min(30).max(240).optional(),
});

adminReservationsRouter.post('/reservations', async (req, res, next) => {
  try {
    const input = adminCreateResSchema.parse(req.body);
    const startAt = parseVnDateTime(input.date, input.time);
    const durationMin = input.durationMin ?? DEFAULT_RESERVATION_DURATION_MIN;

    let assignedTableId: string | null = null;
    if (input.tableId) {
      const conflict = await findTableConflict(input.tableId, startAt, durationMin);
      if (conflict) {
        throw new AppError(
          409,
          'TABLE_TIME_CONFLICT',
          'Selected table is already reserved during this time window',
        );
      }
      assignedTableId = input.tableId;
    } else {
      const free = await findBestFreeTable(input.partySize, startAt, durationMin);
      assignedTableId = free?.id ?? null;
    }

    const code = `RSV-${input.date.replace(/-/g, '').slice(2)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const cancelToken = crypto.randomBytes(16).toString('hex');

    const created = await prisma.reservation.create({
      data: {
        code,
        name: input.name,
        phone: input.phone,
        email: input.email ?? null,
        partySize: input.partySize,
        startAt,
        durationMin,
        tableId: assignedTableId,
        status: assignedTableId ? 'CONFIRMED' : 'PENDING',
        note: input.note ?? null,
        cancelToken,
      },
      include: {
        table: { select: { id: true, code: true, name: true, seats: true, area: true } },
      },
    });

    emitReservationEvent('reservation:created', created);
    res.status(201).json({ reservation: created });
  } catch (err) {
    next(err);
  }
});

const adminPatchResSchema = z.object({
  status: z.enum(RESERVATION_STATUSES).optional(),
  tableId: z.string().nullable().optional(),
  note: z.string().trim().max(400).nullable().optional(),
});

adminReservationsRouter.patch('/reservations/:id', async (req, res, next) => {
  try {
    const data = adminPatchResSchema.parse(req.body);
    const existing = await prisma.reservation.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found');
    }

    const nextTableId = data.tableId !== undefined ? data.tableId : existing.tableId;
    const nextStatus = data.status ?? existing.status;

    if (
      nextTableId &&
      ['PENDING', 'CONFIRMED', 'SEATED'].includes(nextStatus)
    ) {
      const conflict = await findTableConflict(
        nextTableId,
        existing.startAt,
        existing.durationMin,
        existing.id,
      );
      if (conflict) {
        throw new AppError(
          409,
          'TABLE_TIME_CONFLICT',
          'That table already has an overlapping reservation in this 90-minute slot',
        );
      }
    }

    const updated = await prisma.reservation.update({
      where: { id: existing.id },
      data: {
        ...(data.status !== undefined ? { status: data.status } : {}),
        ...(data.tableId !== undefined ? { tableId: data.tableId } : {}),
        ...(data.note !== undefined ? { note: data.note } : {}),
      },
      include: {
        table: { select: { id: true, code: true, name: true, seats: true, area: true } },
      },
    });

    emitReservationEvent('reservation:updated', updated);
    res.json({ reservation: updated });
  } catch (err) {
    next(err);
  }
});
