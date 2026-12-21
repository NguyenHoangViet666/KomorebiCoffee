import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { initSocketServer } from './lib/socket.js';

const app = createApp();
const server = http.createServer(app);
const io = initSocketServer(server);

server.listen(env.PORT, '0.0.0.0', () => {
  console.log(`[komorebi-api] listening on http://0.0.0.0:${env.PORT}`);
});

let shuttingDown = false;
async function gracefulShutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[komorebi-api] Received ${signal}, closing connections cleanly...`);
  try {
    await new Promise<void>((resolve) => {
      io.close(() => {
        server.close(() => resolve());
      });
    });
    await prisma.$disconnect();
    process.exit(0);
  } catch (err) {
    console.error('[komorebi-api] Shutdown error:', err);
    process.exit(1);
  }
}

process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => void gracefulShutdown('SIGINT'));
