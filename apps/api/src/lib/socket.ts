import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { env } from '../config/env.js';
import { AUTH_COOKIE_NAME, verifyAuthToken } from './auth.js';
import { prisma } from './prisma.js';

let ioInstance: SocketIOServer | null = null;

function parseCookies(header?: string): Record<string, string> {
  if (!header) return {};
  const result: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const rawVal = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

const SAFE_ROOM_TOKEN_RE = /^[A-Za-z0-9_-]{8,80}$/;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.WEB_ORIGIN.split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  io.on('connection', async (socket) => {
    // Authenticate admin room automatically via httpOnly JWT cookie on handshake
    const cookies = parseCookies(socket.handshake.headers.cookie);
    const token = cookies[AUTH_COOKIE_NAME];
    if (token) {
      const payload = verifyAuthToken(token);
      if (payload && (payload.role === 'STAFF' || payload.role === 'ADMIN')) {
        const user = await prisma.user.findUnique({
          where: { id: payload.sub },
          select: { id: true, role: true, isActive: true },
        });
        if (user && user.isActive && (user.role === 'STAFF' || user.role === 'ADMIN')) {
          await socket.join('admin');
        }
      }
    }

    socket.on('join:order', (trackingToken: unknown) => {
      if (
        typeof trackingToken === 'string' &&
        trackingToken.length >= 16 &&
        SAFE_ROOM_TOKEN_RE.test(trackingToken)
      ) {
        void socket.join(`order:${trackingToken}`);
      }
    });

    socket.on('join:table', (qrToken: unknown) => {
      if (typeof qrToken === 'string' && SAFE_ROOM_TOKEN_RE.test(qrToken)) {
        void socket.join(`table:${qrToken}`);
      }
    });
  });

  ioInstance = io;
  return io;
}

export function getIO(): SocketIOServer | null {
  return ioInstance;
}

export function emitOrderCreated(payload: unknown): void {
  ioInstance?.to('admin').emit('order:created', payload);
}

export function emitOrderUpdated(
  payload: unknown,
  trackingToken?: string,
  tableQrToken?: string | null,
): void {
  if (!ioInstance) return;
  ioInstance.to('admin').emit('order:updated', payload);
  if (trackingToken) {
    ioInstance.to(`order:${trackingToken}`).emit('order:updated', payload);
  }
  if (tableQrToken) {
    ioInstance.to(`table:${tableQrToken}`).emit('order:updated', payload);
  }
}

export function emitReservationEvent(event: 'reservation:created' | 'reservation:updated', payload: unknown): void {
  ioInstance?.to('admin').emit(event, payload);
}

export function emitStaffCallCreated(payload: unknown): void {
  ioInstance?.to('admin').emit('staffcall:created', payload);
}

export function emitStaffCallResolved(payload: unknown, tableQrToken?: string | null): void {
  if (!ioInstance) return;
  ioInstance.to('admin').emit('staffcall:resolved', payload);
  if (tableQrToken) {
    ioInstance.to(`table:${tableQrToken}`).emit('staffcall:resolved', payload);
  }
}
