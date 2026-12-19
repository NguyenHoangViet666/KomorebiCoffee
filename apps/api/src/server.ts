import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();
const server = http.createServer(app);

const io = new SocketIOServer(server, {
  cors: {
    origin: env.WEB_ORIGIN.split(',').map((o) => o.trim()),
    credentials: true,
  },
});

io.on('connection', (socket) => {
  socket.on('join:order', (trackingToken: unknown) => {
    if (typeof trackingToken === 'string' && trackingToken.length >= 16) {
      void socket.join(`order:${trackingToken}`);
    }
  });

  socket.on('join:table', (qrToken: unknown) => {
    if (typeof qrToken === 'string' && qrToken.length >= 8) {
      void socket.join(`table:${qrToken}`);
    }
  });
});

server.listen(env.PORT, '0.0.0.0', () => {
  console.log(`[komorebi-api] listening on http://0.0.0.0:${env.PORT}`);
});

export { io };
