import fs from 'fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { User } from '../models/User.js';
import { SensorReading } from '../models/SensorReading.js';
import { env } from '../config/env.js';

let mongod;
let app;
let operatorToken;
let adminToken;
let operatorId;

beforeAll(async () => {
  const localMongod = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';
  const binaryOpts = fs.existsSync(localMongod)
    ? { binary: { systemBinary: localMongod } }
    : {};
  mongod = await MongoMemoryServer.create(binaryOpts);
  await mongoose.connect(mongod.getUri());
  app = createApp();

  // Seed an admin user directly in DB for RBAC tests
  const passwordHash = await bcrypt.hash('AdminPass123!', 10);
  const admin = await User.create({
    name: 'Test Admin',
    email: 'admin@test.io',
    passwordHash,
    role: 'admin',
  });
  adminToken = jwt.sign(
    { id: admin._id.toString(), role: admin.role, email: admin.email },
    env.jwtSecret,
    { expiresIn: '1h' }
  );
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('QNX RoboGuard Backend API & RBAC', () => {
  it('GET /api/health returns OK', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('OK');
  });

  it('rejects unauthenticated requests to protected routes', async () => {
    const res = await request(app).get('/api/motors');
    expect(res.status).toBe(401);
  });

  it('public registration always assigns operator role and blocks admin escalation', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Test Operator',
      email: 'operator@test.io',
      password: 'Password123!',
      role: 'admin',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe('operator');
    operatorToken = reg.body.token;
    operatorId = reg.body.user._id;

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('operator@test.io');
  });

  it('enforces operator restrictions on admin-only endpoints', async () => {
    const createAttempt = await request(app)
      .post('/api/motors')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({ motorId: 'MTR-999', name: 'Blocked', type: 'AC', location: 'Bay 1' });
    expect(createAttempt.status).toBe(403);

    const diagAttempt = await request(app)
      .get('/api/analytics/diagnostics')
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(diagAttempt.status).toBe(403);

    const qnxAttempt = await request(app)
      .get('/api/qnx/status')
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(qnxAttempt.status).toBe(403);

    const usersAttempt = await request(app)
      .get('/api/auth/users')
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(usersAttempt.status).toBe(403);
  });

  it('allows admin to create/update motors and validates threshold bounds', async () => {
    const badThreshold = await request(app)
      .post('/api/motors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        motorId: 'MTR-BAD',
        name: 'Invalid Thresholds',
        type: 'AC Servo',
        location: 'Bay 1',
        thresholds: { speedMin: 2000, speedMax: 1000 },
      });
    expect(badThreshold.status).toBe(400);

    const create = await request(app)
      .post('/api/motors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        motorId: 'MTR-900',
        name: 'Test Servo Axis',
        type: 'AC Servo',
        location: 'Test Bay 1',
      });
    expect(create.status).toBe(201);
    expect(create.body.motor.motorId).toBe('MTR-900');
    expect(create.body.motor.healthScore).toBeNull();

    const update = await request(app)
      .put('/api/motors/MTR-900')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ location: 'Test Bay 2' });
    expect(update.status).toBe(200);
    expect(update.body.motor.location).toBe('Test Bay 2');
  });

  it('validates and persists manual sensor readings, evaluates safety, and preserves them when clearing demo data', async () => {
    const invalidRes = await request(app)
      .post('/api/sensors/ingest')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({
        motorId: 'MTR-900',
        vibration: -5,
        temperature: 45,
        speed: 1450,
        current: 12,
        dataSource: 'MANUAL',
      });
    expect(invalidRes.status).toBe(400);

    const res = await request(app)
      .post('/api/sensors/ingest')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({
        motorId: 'MTR-900',
        vibration: 8.2,
        temperature: 92,
        speed: 1450,
        current: 26.5,
        dataSource: 'MANUAL',
      });
    expect(res.status).toBe(201);
    expect(res.body.reading.dataSource).toBe('MANUAL');
    expect(res.body.motorStatus).toBe('CRITICAL');
    expect(res.body.healthScore).toBeLessThan(55);
    expect(res.body.safetyDecision.decision).toBe('EMERGENCY_STOP');
    expect(res.body.alert).toBeTruthy();

    // Add a simulated reading and verify clearDemoData preserves MANUAL reading
    await SensorReading.create({
      motorId: 'MTR-900',
      vibration: 1.5,
      temperature: 45,
      speed: 1450,
      current: 12,
      dataSource: 'SIMULATOR',
    });

    const clearRes = await request(app)
      .delete('/api/simulator/demo-data')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(clearRes.status).toBe(200);
    expect(clearRes.body.deletedCount).toBeGreaterThanOrEqual(1);

    const remainingManual = await SensorReading.countDocuments({
      motorId: 'MTR-900',
      dataSource: 'MANUAL',
    });
    expect(remainingManual).toBe(1);
  });

  it('evaluates safety decisions in SIMULATION mode', async () => {
    const res = await request(app)
      .post('/api/safety/evaluate')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({
        motorId: 'MTR-900',
        vibration: 8.2,
        temperature: 92,
        speed: 1450,
        current: 26.5,
      });
    expect(res.status).toBe(201);
    expect(res.body.decision.decision).toBe('EMERGENCY_STOP');
    expect(res.body.decision.executionMode).toBe('SIMULATION');
  });

  it('creates, acknowledges, and resolves alerts with actor tracking', async () => {
    const created = await request(app)
      .post('/api/alerts')
      .set('Authorization', `Bearer ${operatorToken}`)
      .send({
        motorId: 'MTR-900',
        title: 'Test Overheat Alert',
        description: 'Temp exceeded threshold',
        severity: 'CRITICAL',
      });
    expect(created.status).toBe(201);
    const alertId = created.body.alert._id;

    const ack = await request(app)
      .patch(`/api/alerts/${alertId}/acknowledge`)
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(ack.status).toBe(200);
    expect(ack.body.alert.status).toBe('ACKNOWLEDGED');
    expect(ack.body.alert.acknowledgedBy).toBe('operator@test.io');

    const resolved = await request(app)
      .patch(`/api/alerts/${alertId}/resolve`)
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(resolved.status).toBe(200);
    expect(resolved.body.alert.status).toBe('RESOLVED');
  });

  it('returns operator overview and admin diagnostics', async () => {
    const dash = await request(app)
      .get('/api/analytics/dashboard')
      .set('Authorization', `Bearer ${operatorToken}`);
    expect(dash.status).toBe(200);
    expect(dash.body.priorityMotors.length).toBeGreaterThan(0);

    const diag = await request(app)
      .get('/api/analytics/diagnostics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(diag.status).toBe(200);
    expect(diag.body.qnxEngine.mode).toBe('SIMULATION');
  });

  it('allows admin to manage user roles and delete motor without deleting historical telemetry', async () => {
    const roleRes = await request(app)
      .patch(`/api/auth/users/${operatorId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'admin' });
    expect(roleRes.status).toBe(200);
    expect(roleRes.body.user.role).toBe('admin');

    const del = await request(app)
      .delete('/api/motors/MTR-900')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(del.status).toBe(200);

    const preservedReadings = await SensorReading.countDocuments({ motorId: 'MTR-900' });
    expect(preservedReadings).toBeGreaterThan(0);
  });
});
