import { io, type Socket } from 'socket.io-client';

let sharedSocket: Socket | null = null;

/**
 * Shared Socket.IO client configured with auto-reconnect and cookie credentials.
 * Uses same-origin proxy in dev/preview or VITE_WS_URL when configured.
 */
export function getSocket(): Socket {
  if (!sharedSocket) {
    sharedSocket = io({
      withCredentials: true,
      autoConnect: true,
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 6000,
    });
  }
  return sharedSocket;
}

export function resetSocketConnection(): void {
  if (sharedSocket) {
    sharedSocket.disconnect();
    sharedSocket = null;
  }
}
