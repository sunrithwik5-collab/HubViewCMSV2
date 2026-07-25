import { io } from 'socket.io-client';

export const BACKEND_URL = 'http://localhost:3000';

export const socket = io(BACKEND_URL, {
  transports: ['websocket'],
  autoConnect: true,
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
});

socket.on('connect', () => {
  console.log('[Display] Connected to HubView Server:', socket.id);
});

socket.on('disconnect', (reason) => {
  console.warn('[Display] Disconnected:', reason);
});

socket.on('connect_error', (err) => {
  console.error('[Display] Connection error:', err.message);
});
