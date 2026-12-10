import { io, type Socket } from 'socket.io-client';

export function createAdminSocket(token: string): Socket {
  return io({
    path: '/socket.io',
    auth: { token },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1500,
  });
}
