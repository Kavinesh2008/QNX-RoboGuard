import { Motor } from '../models/Motor.js';
import { SensorReading } from '../models/SensorReading.js';
import { Alert } from '../models/Alert.js';
import { SystemLog } from '../models/SystemLog.js';
import { detectPrimaryAnomaly, evaluateMotorTelemetry } from '../utils/healthCalculator.js';
import { qnxAdapter } from './qnxAdapter.js';
import { env } from '../config/env.js';

export const SCENARIOS = [
  'NORMAL',
  'GRADUAL_OVERHEAT',
  'ABNORMAL_VIBRATION',
  'HIGH_CURRENT',
  'SPEED_VARIATION',
  'CRITICAL_FAULT',
];

class SensorSimulator {
  constructor() {
    this.running = false;
    this.paused = false;
    this.intervalMs = env.simulatorIntervalMs;
    this.timer = null;
    this.io = null;
    this.scenarios = {};
    this.tickCount = {};
    this.lastSafetyRun = {};
  }

  attachIo(io) {
    this.io = io;
  }

  getStatus() {
    return {
      running: this.running,
      paused: this.paused,
      intervalMs: this.intervalMs,
      activeScenarios: { ...this.scenarios },
      availableScenarios: SCENARIOS,
    };
  }

  start() {
    if (this.running && !this.paused) return this.getStatus();
    this.running = true;
    this.paused = false;
    if (this.timer) clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (!this.paused) {
        this.tick().catch((err) => console.error('[Simulator Tick Error]', err.message));
      }
    }, this.intervalMs);
    return this.getStatus();
  }

  pause() {
    if (this.running) this.paused = true;
    return this.getStatus();
  }

  resume() {
    if (!this.running) return this.start();
    this.paused = false;
    return this.getStatus();
  }

  stop() {
    this.running = false;
    this.paused = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    return this.getStatus();
  }

  setScenario(motorId, scenario) {
    const id = motorId.toUpperCase();
    if (!SCENARIOS.includes(scenario)) {
      throw new Error(`Invalid scenario. Must be one of: ${SCENARIOS.join(', ')}`);
    }
    this.scenarios[id] = scenario;
    this.tickCount[id] = 0;
    delete this.lastSafetyRun[id];
    return this.getStatus();
  }

  async clearDemoData(actor = 'admin') {
    const deletedReadings = await SensorReading.deleteMany({ dataSource: 'SIMULATOR' });
    const motors = await Motor.find();
    for (const m of motors) {
      const latestReal = await SensorReading.findOne({
        motorId: m.motorId,
        dataSource: { $in: ['MANUAL', 'DEVICE'] },
      })
        .sort({ timestamp: -1 })
        .lean();

      if (latestReal) {
        const { healthScore, status } = evaluateMotorTelemetry(latestReal, m.thresholds);
        m.healthScore = healthScore;
        m.status = status;
      } else {
        m.healthScore = null;
        m.status = 'OFFLINE';
      }
      await m.save();
    }
    await SystemLog.create({
      component: 'AUDIT',
      level: 'WARN',
      actor,
      message: `Cleared ${deletedReadings.deletedCount} simulated demo readings (manual & device records preserved).`,
    });
    return { deletedCount: deletedReadings.deletedCount };
  }

  setIntervalMs(ms) {
    const clamped = Math.max(500, Math.min(30000, Number(ms) || 2000));
    this.intervalMs = clamped;
    if (this.running) this.start();
    return this.getStatus();
  }

  _generateValues(motorId, scenario) {
    const step = (this.tickCount[motorId] = (this.tickCount[motorId] || 0) + 1);
    const jitter = (amp) => (Math.random() - 0.5) * 2 * amp;

    switch (scenario) {
      case 'GRADUAL_OVERHEAT': {
        const ramp = Math.min(44, step * 2.5);
        return {
          vibration: Number((2.2 + jitter(0.4)).toFixed(2)),
          temperature: Number((48 + ramp + jitter(1.2)).toFixed(1)),
          speed: Math.round(1450 + jitter(35)),
          current: Number((15.5 + ramp * 0.12 + jitter(0.6)).toFixed(2)),
        };
      }
      case 'ABNORMAL_VIBRATION':
        return {
          vibration: Number((5.6 + jitter(0.9)).toFixed(2)),
          temperature: Number((64 + jitter(2.5)).toFixed(1)),
          speed: Math.round(1420 + jitter(50)),
          current: Number((16.8 + jitter(1.0)).toFixed(2)),
        };
      case 'HIGH_CURRENT':
        return {
          vibration: Number((3.1 + jitter(0.5)).toFixed(2)),
          temperature: Number((72 + jitter(2.5)).toFixed(1)),
          speed: Math.round(1380 + jitter(40)),
          current: Number((23.5 + jitter(1.8)).toFixed(2)),
        };
      case 'SPEED_VARIATION':
        return {
          vibration: Number((3.4 + jitter(0.8)).toFixed(2)),
          temperature: Number((60 + jitter(2.0)).toFixed(1)),
          speed: Math.round(1250 + Math.sin(step * 0.8) * 520 + jitter(60)),
          current: Number((17.2 + jitter(2.2)).toFixed(2)),
        };
      case 'CRITICAL_FAULT':
        return {
          vibration: Number((8.1 + jitter(1.1)).toFixed(2)),
          temperature: Number((93.5 + jitter(2.5)).toFixed(1)),
          speed: Math.round(1080 + jitter(120)),
          current: Number((27.8 + jitter(1.9)).toFixed(2)),
        };
      case 'NORMAL':
      default:
        return {
          vibration: Number((1.45 + jitter(0.35)).toFixed(2)),
          temperature: Number((46.5 + jitter(2.2)).toFixed(1)),
          speed: Math.round(1480 + jitter(28)),
          current: Number((12.4 + jitter(1.1)).toFixed(2)),
        };
    }
  }

  async tick() {
    const motors = await Motor.find({ status: { $ne: 'OFFLINE' } });
    if (!motors.length) return;

    const now = Date.now();

    for (const motor of motors) {
      const scenario = this.scenarios[motor.motorId] || 'NORMAL';
      const vals = this._generateValues(motor.motorId, scenario);
      const { healthScore, status } = evaluateMotorTelemetry(vals, motor.thresholds);

      const reading = await SensorReading.create({
        motorId: motor.motorId,
        ...vals,
        healthScore,
        dataSource: 'SIMULATOR',
        timestamp: new Date(),
      });

      const prevStatus = motor.status;
      motor.healthScore = healthScore;
      motor.status = status;
      await motor.save();

      if (status === 'WARNING' || status === 'CRITICAL') {
        const existingOpen = await Alert.findOne({
          motorId: motor.motorId,
          status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
          severity: status,
        });

        const anomaly = detectPrimaryAnomaly(vals, motor.thresholds);

        if (!existingOpen) {
          const alert = await Alert.create({
            motorId: motor.motorId,
            motorName: motor.name,
            title:
              status === 'CRITICAL'
                ? `Critical ${anomaly.param} Fault on ${motor.motorId}`
                : `${anomaly.param} Threshold Exceeded on ${motor.motorId}`,
            description: `Simulated ${scenario.replace('_', ' ')}: ${anomaly.param} measured ${anomaly.observed} (limit ${anomaly.threshold}).`,
            type: scenario,
            triggeredParameter: anomaly.param,
            observedValue: anomaly.observed,
            thresholdValue: anomaly.threshold,
            severity: status,
            status: 'OPEN',
            recommendedAction:
              status === 'CRITICAL'
                ? `${anomaly.action} Evaluate QNX safety posture immediately.`
                : anomaly.action,
          });
          if (this.io) this.io.emit('alert:new', alert);
        }

        // Evaluate deterministic safety rules with 15s cooldown or on status transition
        if (prevStatus !== status || now - (this.lastSafetyRun[motor.motorId] || 0) > 15000) {
          this.lastSafetyRun[motor.motorId] = now;
          qnxAdapter
            .evaluateSafety({ motorId: motor.motorId, ...vals, healthScore }, this.io)
            .catch(() => {});
        }
      }

      if (!this.running || this.paused) return;

      if (this.io) {
        this.io.emit('sensor:update', {
          reading,
          motorStatus: status,
          healthScore,
          scenario,
          statusChanged: prevStatus !== status,
        });
      }
    }
  }
}

export const sensorSimulator = new SensorSimulator();
