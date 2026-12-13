import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Motor } from '../models/Motor.js';
import { SensorReading } from '../models/SensorReading.js';
import { Alert } from '../models/Alert.js';
import { SafetyDecision } from '../models/SafetyDecision.js';
import { SystemLog } from '../models/SystemLog.js';

const DEMO_MOTORS = [
  {
    motorId: 'MTR-101',
    name: 'Gantry Axis X-Drive',
    type: 'AC Brushless Servo',
    location: 'Assembly Bay A1',
    description: 'Primary high-torque gantry linear actuator motor.',
    status: 'HEALTHY',
    healthScore: 95,
  },
  {
    motorId: 'MTR-102',
    name: 'Robotic Arm Wrist J4',
    type: 'Harmonic Servo Unit',
    location: 'Welding Cell B2',
    description: '6-axis robotic wrist precision drive motor.',
    status: 'HEALTHY',
    healthScore: 91,
  },
  {
    motorId: 'MTR-103',
    name: 'Conveyor Main Spindle',
    type: '3-Phase Induction',
    location: 'Transfer Line C1',
    description: 'Continuous duty conveyor belt drive spindle.',
    status: 'WARNING',
    healthScore: 72,
  },
  {
    motorId: 'MTR-104',
    name: 'Palletizer Lift Hoist',
    type: 'High-Torque Stepper',
    location: 'Packaging Zone D3',
    description: 'Vertical lift hoist motor with regenerative braking.',
    status: 'HEALTHY',
    healthScore: 89,
  },
  {
    motorId: 'MTR-105',
    name: 'CNC Rotary Turret',
    type: 'Direct-Drive Torque',
    location: 'Machining Cell E1',
    description: 'High-RPM indexing turret motor.',
    status: 'CRITICAL',
    healthScore: 48,
  },
];

export async function seedDatabase({ silentIfExists = false } = {}) {
  // Optional admin & operator bootstrap when passwords are provided in .env
  if (env.adminPassword) {
    const existingAdmin = await User.findOne({ email: env.adminEmail.toLowerCase() });
    if (!existingAdmin) {
      const passwordHash = await bcrypt.hash(env.adminPassword, 10);
      await User.create({
        name: env.adminName,
        email: env.adminEmail.toLowerCase(),
        passwordHash,
        role: 'admin',
      });
      console.log(`[Seed] Created initial admin user: ${env.adminEmail}`);
    }
  }

  if (env.operatorPassword) {
    const existingOp = await User.findOne({ email: env.operatorEmail.toLowerCase() });
    if (!existingOp) {
      const passwordHash = await bcrypt.hash(env.operatorPassword, 10);
      await User.create({
        name: env.operatorName,
        email: env.operatorEmail.toLowerCase(),
        passwordHash,
        role: 'operator',
      });
      console.log(`[Seed] Created initial operator user: ${env.operatorEmail}`);
    }
  }

  const existingMotors = await Motor.countDocuments();
  if (existingMotors > 0 && silentIfExists) {
    return;
  }

  for (const m of DEMO_MOTORS) {
    await Motor.updateOne({ motorId: m.motorId }, { $setOnInsert: m }, { upsert: true });
  }

  // Seed initial readings if none exist
  const readingCount = await SensorReading.countDocuments();
  if (readingCount === 0) {
    const now = Date.now();
    const readings = [];
    for (const m of DEMO_MOTORS) {
      for (let i = 10; i >= 0; i--) {
        const isWarn = m.status === 'WARNING';
        const isCrit = m.status === 'CRITICAL';
        readings.push({
          motorId: m.motorId,
          vibration: isCrit ? 7.4 : isWarn ? 4.8 : 1.5,
          temperature: isCrit ? 91.2 : isWarn ? 76.4 : 47.0,
          speed: isCrit ? 1120 : isWarn ? 1390 : 1480,
          current: isCrit ? 25.4 : isWarn ? 19.8 : 12.2,
          healthScore: m.healthScore,
          dataSource: 'SIMULATOR',
          timestamp: new Date(now - i * 60000),
        });
      }
    }
    await SensorReading.insertMany(readings);
  }

  const alertCount = await Alert.countDocuments();
  if (alertCount === 0) {
    await Alert.insertMany([
      {
        motorId: 'MTR-105',
        title: 'Critical Bearing Vibration & Thermal Spike',
        description: 'Demo seed alert: Vibration exceeded 7.0 mm/s and stator temperature reached 91.2°C.',
        type: 'CRITICAL_FAULT',
        severity: 'CRITICAL',
        status: 'OPEN',
        recommendedAction: 'Execute EMERGENCY_STOP via QNX Safety Engine and inspect turret bearing.',
      },
      {
        motorId: 'MTR-103',
        title: 'Elevated Winding Temperature Trend',
        description: 'Demo seed alert: Stator temperature sustained above 75°C threshold.',
        type: 'HIGH_TEMPERATURE',
        severity: 'WARNING',
        status: 'OPEN',
        recommendedAction: 'Check cooling fan airflow and reduce conveyor duty cycle.',
      },
    ]);
  }

  const decisionCount = await SafetyDecision.countDocuments();
  if (decisionCount === 0) {
    await SafetyDecision.create({
      motorId: 'MTR-105',
      decision: 'REDUCE_LOAD',
      reason: 'SIMULATION: Initial seed safety evaluation for MTR-105.',
      inputSnapshot: {
        vibration: 7.4,
        temperature: 91.2,
        speed: 1120,
        current: 25.4,
        healthScore: 48,
      },
      executionMode: 'SIMULATION',
      latencyMs: null,
    });
  }

  await SystemLog.create({
    component: 'BACKEND',
    level: 'INFO',
    message: 'Database seeded with demonstration industrial motor fleet.',
    executionMode: env.qnxMode,
  });

  console.log('[Seed] Demonstration motor fleet, telemetry, and alerts ready.');
}

// Allow standalone CLI execution: `node seed/seedData.js`
const isDirectRun = process.argv[1] === fileURLToPath(import.meta.url);
if (isDirectRun) {
  connectDB()
    .then(() => seedDatabase({ silentIfExists: false }))
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
