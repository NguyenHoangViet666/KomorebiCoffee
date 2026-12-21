import { Router } from 'express';
import crypto from 'node:crypto';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import {
  createReservationSchema,
  DEFAULT_RESERVATION_DURATION_MIN,
} from '@komorebi/shared';
import { prisma } from '../lib/prisma.js';
import { getShopSettings, getVietnamClock, parseTimeToMinutes } from '../lib/settings.js';
import { emitReservationEvent } from '../lib/socket.js';
import { AppError } from '../middleware/error.js';

export const reservationsRouter = Router();

const reservationCreateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'test' ? 1000 : 20,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many reservation requests. Please try again later.',
      },
    });
  },
});

const ACTIVE_RES_STATUSES = ['PENDING', 'CONFIRMED', 'SEATED'] as const;
const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'] as const;

export function parseVnDateTime(dateStr: string, timeStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [h, min] = timeStr.split(':').map(Number);
  return new Date(Date.UTC(y!, (m ?? 1) - 1, d!, (h ?? 0) - 7, min ?? 0, 0, 0));
}

export function getDateBoundsVn(dateStr: string): {
  dayStart: Date;
  dayEnd: Date;
  dayKey: (typeof DAY_KEYS)[number];
} {
  const [y, m, d] = dateStr.split('-').map(Number);
  const noonUtc = new Date(Date.UTC(y!, (m ?? 1) - 1, d!, 12, 0, 0));
  const dayKey = DAY_KEYS[noonUtc.getUTCDay()] ?? 'mon';
  const dayStart = new Date(Date.UTC(y!, (m ?? 1) - 1, d!, -7, 0, 0, 0));
  const dayEnd = new Date(Date.UTC(y!, (m ?? 1) - 1, d! + 1, -7, 0, 0, 0));
  return { dayStart, dayEnd, dayKey };
}

export function intervalsOverlap(
  aStart: Date,
  aDurMin: number,
  bStart: Date,
  bDurMin: number,
): boolean {
  const aEnd = aStart.getTime() + aDurMin * 60_000;
  const bEnd = bStart.getTime() + bDurMin * 60_000;
  return aStart.getTime() < bEnd && bStart.getTime() < aEnd;
}

export async function findTableConflict(
  tableId: string,
  startAt: Date,
  durationMin: number,
  excludeReservationId?: string,
): Promise<boolean> {
  const windowStart = new Date(startAt.getTime() - 180 * 60_000);
  const windowEnd = new Date(startAt.getTime() + (durationMin + 180) * 60_000);

  const candidates = await prisma.reservation.findMany({
    where: {
      tableId,
      status: { in: [...ACTIVE_RES_STATUSES] },
      startAt: { gte: windowStart, lte: windowEnd },
      ...(excludeReservationId ? { id: { not: excludeReservationId } } : {}),
    },
    select: { id: true, startAt: true, durationMin: true },
  });

  return candidates.some((c) => intervalsOverlap(startAt, durationMin, c.startAt, c.durationMin));
}

export async function findBestFreeTable(
  partySize: number,
  startAt: Date,
  durationMin: number,
  preferredArea?: string,
): Promise<{ id: string; code: string; name: string; seats: number; area: string | null } | null> {
  const tables = await prisma.diningTable.findMany({
    where: { isActive: true, seats: { gte: partySize } },
    orderBy: [{ seats: 'asc' }, { code: 'asc' }],
    select: { id: true, code: true, name: true, seats: true, area: true },
  });

  if (tables.length === 0) return null;

  const normalizedPref = preferredArea?.trim().toLowerCase();
  const orderedTables = normalizedPref
    ? [
        ...tables.filter((t) => (t.area ?? '').trim().toLowerCase() === normalizedPref),
        ...tables.filter((t) => (t.area ?? '').trim().toLowerCase() !== normalizedPref),
      ]
    : tables;

  const windowStart = new Date(startAt.getTime() - 180 * 60_000);
  const windowEnd = new Date(startAt.getTime() + (durationMin + 180) * 60_000);
  const existing = await prisma.reservation.findMany({
    where: {
      tableId: { in: orderedTables.map((t) => t.id) },
      status: { in: [...ACTIVE_RES_STATUSES] },
      startAt: { gte: windowStart, lte: windowEnd },
    },
    select: { tableId: true, startAt: true, durationMin: true },
  });

  for (const tbl of orderedTables) {
    const busy = existing.some(
      (r) => r.tableId === tbl.id && intervalsOverlap(startAt, durationMin, r.startAt, r.durationMin),
    );
    if (!busy) return tbl;
  }

  return null;
}

const availabilityQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  partySize: z.coerce.number().int().min(1).max(12),
  time: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

reservationsRouter.get('/reservations/availability', async (req, res, next) => {
  try {
    const { date, partySize, time } = availabilityQuerySchema.parse(req.query);
    const settings = await getShopSettings();
    const { dayStart, dayEnd, dayKey } = getDateBoundsVn(date);
    const hours = settings.openingHours[dayKey];

    const todayStr = getVietnamClock().dateStr;
    const maxDateMs = new Date(`${todayStr}T00:00:00Z`).getTime() + 30 * 24 * 60 * 60 * 1000;
    const reqDateMs = new Date(`${date}T00:00:00Z`).getTime();
    if (reqDateMs < new Date(`${todayStr}T00:00:00Z`).getTime() || reqDateMs > maxDateMs) {
      res.json({ date, partySize, slots: [], floorPlan: [] });
      return;
    }

    if (!hours || hours.closed) {
      res.json({ date, partySize, slots: [], floorPlan: [] });
      return;
    }

    const openMin = parseTimeToMinutes(hours.open);
    const closeMin = parseTimeToMinutes(hours.close);
    const durationMin = DEFAULT_RESERVATION_DURATION_MIN;

    const [allTables, existingRes] = await Promise.all([
      prisma.diningTable.findMany({
        where: { isActive: true },
        orderBy: [{ seats: 'asc' }, { code: 'asc' }],
        select: { id: true, code: true, name: true, seats: true, area: true },
      }),
      prisma.reservation.findMany({
        where: {
          status: { in: [...ACTIVE_RES_STATUSES] },
          startAt: { gte: dayStart, lt: dayEnd },
          tableId: { not: null },
        },
        select: { tableId: true, startAt: true, durationMin: true },
      }),
    ]);

    const fittingTables = allTables.filter((t) => t.seats >= partySize);
    const nowMs = Date.now();
    const slots: Array<{ time: string; available: boolean; freeTables: number; canRequestPending: boolean }> = [];

    for (let m = openMin; m + durationMin <= closeMin; m += 30) {
      const hh = String(Math.floor(m / 60)).padStart(2, '0');
      const mm = String(m % 60).padStart(2, '0');
      const timeStr = `${hh}:${mm}`;
      const startAt = parseVnDateTime(date, timeStr);

      // Exclude past slots
      if (startAt.getTime() <= nowMs) continue;

      let freeTables = 0;
      for (const tbl of fittingTables) {
        const busy = existingRes.some(
          (r) =>
            r.tableId === tbl.id &&
            intervalsOverlap(startAt, durationMin, r.startAt, r.durationMin),
        );
        if (!busy) freeTables += 1;
      }

      slots.push({
        time: timeStr,
        available: freeTables > 0,
        freeTables,
        canRequestPending: freeTables === 0,
      });
    }

    // Build live 3-zone floor plan snapshot for the requested slot (or earliest available slot)
    const activeTime = time ?? slots.find((s) => s.available)?.time ?? slots[0]?.time;
    const floorPlan = activeTime
      ? (() => {
          const slotStart = parseVnDateTime(date, activeTime);
          return allTables
            .slice()
            .sort((a, b) => a.code.localeCompare(b.code))
            .map((tbl) => {
              const busy = existingRes.some(
                (r) =>
                  r.tableId === tbl.id &&
                  intervalsOverlap(slotStart, durationMin, r.startAt, r.durationMin),
              );
              return {
                id: tbl.id,
                code: tbl.code,
                name: tbl.name,
                seats: tbl.seats,
                area: tbl.area ?? 'Trong nhà',
                available: !busy,
                fitsParty: tbl.seats >= partySize,
              };
            });
        })()
      : [];

    res.json({ date, partySize, durationMin, activeTime: activeTime ?? null, slots, floorPlan });
  } catch (err) {
    next(err);
  }
});

reservationsRouter.post('/reservations', reservationCreateLimiter, async (req, res, next) => {
  try {
    const input = createReservationSchema.parse(req.body);
    const settings = await getShopSettings();
    const { dayKey } = getDateBoundsVn(input.date);
    const hours = settings.openingHours[dayKey];

    const todayStr = getVietnamClock().dateStr;
    const minDateMs = new Date(`${todayStr}T00:00:00Z`).getTime();
    const maxDateMs = minDateMs + 30 * 24 * 60 * 60 * 1000;
    const reqDateMs = new Date(`${input.date}T00:00:00Z`).getTime();

    if (reqDateMs < minDateMs || reqDateMs > maxDateMs) {
      throw new AppError(400, 'DATE_OUT_OF_RANGE', 'Reservations can be made from today up to 30 days ahead');
    }

    if (!hours || hours.closed) {
      throw new AppError(400, 'SHOP_CLOSED_ON_DATE', 'Shop is closed on the selected date');
    }

    const startMin = parseTimeToMinutes(input.time);
    const openMin = parseTimeToMinutes(hours.open);
    const closeMin = parseTimeToMinutes(hours.close);
    const durationMin = DEFAULT_RESERVATION_DURATION_MIN;

    if (startMin < openMin || startMin + durationMin > closeMin) {
      throw new AppError(
        400,
        'OUTSIDE_OPENING_HOURS',
        'Reservation slot must finish before closing time',
      );
    }

    const startAt = parseVnDateTime(input.date, input.time);
    if (startAt.getTime() <= Date.now()) {
      throw new AppError(400, 'PAST_TIME_NOT_ALLOWED', 'Cannot book a reservation time in the past');
    }

    const freeTable = await findBestFreeTable(
      input.partySize,
      startAt,
      durationMin,
      input.preferredArea,
    );
    const code = `RSV-${input.date.replace(/-/g, '').slice(2)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const cancelToken = crypto.randomBytes(16).toString('hex');

    const created = await prisma.reservation.create({
      data: {
        code,
        userId: req.user?.id ?? null,
        name: input.name,
        phone: input.phone,
        email: input.email ?? null,
        partySize: input.partySize,
        startAt,
        durationMin,
        tableId: freeTable?.id ?? null,
        status: freeTable ? 'CONFIRMED' : 'PENDING',
        note: input.note ?? null,
        cancelToken,
      },
      include: {
        table: { select: { id: true, code: true, name: true, seats: true, area: true } },
      },
    });

    emitReservationEvent('reservation:created', created);

    res.status(201).json({
      reservation: created,
    });
  } catch (err) {
    next(err);
  }
});

reservationsRouter.get('/reservations/:code', async (req, res, next) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const reservation = await prisma.reservation.findUnique({
      where: { code: req.params.code },
      include: {
        table: { select: { id: true, code: true, name: true, seats: true, area: true } },
      },
    });

    if (!reservation || (reservation.cancelToken !== token && reservation.userId !== req.user?.id)) {
      throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found');
    }

    res.json({ reservation });
  } catch (err) {
    next(err);
  }
});

reservationsRouter.post('/reservations/:code/cancel', async (req, res, next) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const reservation = await prisma.reservation.findUnique({
      where: { code: req.params.code },
    });

    if (!reservation || (reservation.cancelToken !== token && reservation.userId !== req.user?.id)) {
      throw new AppError(404, 'RESERVATION_NOT_FOUND', 'Reservation not found');
    }

    if (['COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(reservation.status)) {
      throw new AppError(409, 'CANNOT_CANCEL_RESERVATION', 'Reservation cannot be cancelled in its current state');
    }

    const updated = await prisma.reservation.update({
      where: { id: reservation.id },
      data: { status: 'CANCELLED' },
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
