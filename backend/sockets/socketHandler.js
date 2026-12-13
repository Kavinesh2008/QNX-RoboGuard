import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { sensorSimulator } from '../services/sensorSimulator.js';

export function setupSocketHandlers(io) {
  sensorSimulator.attachIo(io);

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required for real-time telemetry stream.'));
    }
    try {
      socket.user = jwt.verify(token, env.jwtSecret);
      next();
    } catch {
      next(new Error('Invalid or expired Socket.IO token.'));
    }
  });

  io.on('connection', (socket) => {
    socket.emit('simulator:status', sensorSimulator.getStatus());

    socket.on('disconnect', () => {
      // client disconnected
    });
  });
}
