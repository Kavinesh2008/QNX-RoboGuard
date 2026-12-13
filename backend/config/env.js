import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const jwtSecret = process.env.JWT_SECRET || 'dev_only_fallback_secret_change_in_prod';
if (
  (process.env.NODE_ENV || 'development') === 'production' &&
  (!process.env.JWT_SECRET || jwtSecret === 'dev_only_fallback_secret_change_in_prod')
) {
  throw new Error('FATAL: JWT_SECRET must be set to a strong secret in production.');
}

const rawClientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const clientUrls = rawClientUrl
  .split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: clientUrls[0] || 'http://localhost:5173',
  clientUrls,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/qnx-roboguard',
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mlServiceUrl: process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000',
  mlTimeoutMs: Number(process.env.ML_TIMEOUT_MS) || 5000,
  qnxMode: process.env.QNX_MODE === 'QNX_LIVE' ? 'QNX_LIVE' : 'SIMULATION',
  qnxHost: process.env.QNX_HOST || '127.0.0.1',
  qnxPort: Number(process.env.QNX_PORT) || 9100,
  simulatorIntervalMs: Number(process.env.SIMULATOR_INTERVAL_MS) || 2000,
  simulatorAutoStart: process.env.SIMULATOR_AUTO_START === 'true',
  autoSeed:
    process.env.AUTO_SEED === 'true' ||
    (process.env.NODE_ENV || 'development') !== 'production',
  adminName: process.env.ADMIN_NAME || 'System Administrator',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@roboguard.io',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  operatorName: process.env.OPERATOR_NAME || 'Plant Operator',
  operatorEmail: process.env.OPERATOR_EMAIL || 'operator@roboguard.io',
  operatorPassword: process.env.OPERATOR_PASSWORD || '',
};
