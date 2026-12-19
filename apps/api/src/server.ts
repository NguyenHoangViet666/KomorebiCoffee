import http from 'node:http';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { initSocketServer } from './lib/socket.js';

const app = createApp();
const server = http.createServer(app);

initSocketServer(server);

server.listen(env.PORT, '0.0.0.0', () => {
  console.log(`[komorebi-api] listening on http://0.0.0.0:${env.PORT}`);
});
