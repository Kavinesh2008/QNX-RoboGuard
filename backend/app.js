import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import motorRoutes from './routes/motorRoutes.js';
import sensorRoutes from './routes/sensorRoutes.js';
import predictionRoutes from './routes/predictionRoutes.js';
import alertRoutes from './routes/alertRoutes.js';
import safetyRoutes from './routes/safetyRoutes.js';
import analyticsRoutes from './routes/analyticsRoutes.js';
import qnxRoutes from './routes/qnxRoutes.js';
import simulatorRoutes from './routes/simulatorRoutes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (env.clientUrls.includes('*') || env.clientUrls.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS blocked for origin: ${origin}`));
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'OK',
      service: 'QNX RoboGuard Backend',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/motors', motorRoutes);
  app.use('/api/sensors', sensorRoutes);
  app.use('/api/predictions', predictionRoutes);
  app.use('/api/alerts', alertRoutes);
  app.use('/api/safety', safetyRoutes);
  app.use('/api/analytics', analyticsRoutes);
  app.use('/api/qnx', qnxRoutes);
  app.use('/api/simulator', simulatorRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
