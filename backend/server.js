import http from 'http';
import { Server } from 'socket.io';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { setupSocketHandlers } from './sockets/socketHandler.js';
import { sensorSimulator } from './services/sensorSimulator.js';
import { seedDatabase } from './seed/seedData.js';

async function bootstrap() {
  await connectDB();
  console.log(`[MongoDB] Connected to ${env.mongodbUri}`);

  // Only auto-seed in non-production unless AUTO_SEED=true is explicitly set
  if (env.autoSeed) {
    await seedDatabase({ silentIfExists: true });
  }

  const app = createApp();
  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: env.clientUrls,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
      credentials: true,
    },
  });

  app.set('io', io);
  setupSocketHandlers(io);

  if (env.simulatorAutoStart) {
    sensorSimulator.start();
    console.log(`[Simulator] Auto-started (${env.simulatorIntervalMs}ms interval)`);
  }

  server.listen(env.port, () => {
    console.log(`[Server] QNX RoboGuard Backend listening on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('[Fatal Startup Error]', err);
  process.exit(1);
});
