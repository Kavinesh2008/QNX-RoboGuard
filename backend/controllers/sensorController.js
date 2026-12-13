import { z } from 'zod';
import { Motor } from '../models/Motor.js';
import { SensorReading } from '../models/SensorReading.js';
import { Alert } from '../models/Alert.js';
import { qnxAdapter } from '../services/qnxAdapter.js';
import { detectPrimaryAnomaly, evaluateMotorTelemetry } from '../utils/healthCalculator.js';

export const ingestSchema = z.object({
  motorId: z.string().min(2).max(32),
  vibration: z.number().finite().min(0).max(100),
  temperature: z.number().finite().min(-40).max(250),
  speed: z.number().finite().min(0).max(10000),
  current: z.number().finite().min(0).max(500),
  dataSource: z.enum(['MANUAL', 'SIMULATOR', 'DEVICE']).default('MANUAL'),
  timestamp: z.string().datetime().optional(),
});

const RANGE_MS = {
  '15m': 15 * 60 * 1000,
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
};

export async function ingestReading(req, res, next) {
  try {
    const motorId = req.body.motorId.toUpperCase();
    const motor = await Motor.findOne({ motorId });
    if (!motor) {
      return res.status(404).json({ message: `Motor ${motorId} not found.` });
    }

    const readingTime = req.body.timestamp ? new Date(req.body.timestamp) : new Date();
    if (Number.isNaN(readingTime.getTime())) {
      return res.status(400).json({ message: 'Invalid reading timestamp.' });
    }

    const vals = {
      vibration: req.body.vibration,
      temperature: req.body.temperature,
      speed: req.body.speed,
      current: req.body.current,
    };

    const { healthScore, status } = evaluateMotorTelemetry(vals, motor.thresholds);
    const reading = await SensorReading.create({
      motorId,
      ...vals,
      healthScore,
      dataSource: req.body.dataSource,
      timestamp: readingTime,
    });

    motor.healthScore = healthScore;
    motor.status = status;
    await motor.save();

    const io = req.app.get('io');

    // Evaluate deterministic safety rules for this reading
    let safetyDecision = null;
    try {
      safetyDecision = await qnxAdapter.evaluateSafety(
        { motorId, ...vals, healthScore },
        io
      );
    } catch {
      // If QNX_LIVE is unreachable, reading is still saved; safety error is logged by qnxAdapter
    }

    // Generate deduplicated alert if threshold breached
    let createdAlert = null;
    if (status === 'WARNING' || status === 'CRITICAL') {
      const existingOpen = await Alert.findOne({
        motorId,
        status: { $in: ['OPEN', 'ACKNOWLEDGED'] },
        severity: status,
      });

      if (!existingOpen) {
        const anomaly = detectPrimaryAnomaly(vals, motor.thresholds);
        createdAlert = await Alert.create({
          motorId,
          motorName: motor.name,
          title:
            status === 'CRITICAL'
              ? `Critical ${anomaly.param} Fault on ${motorId}`
              : `${anomaly.param} Threshold Exceeded on ${motorId}`,
          description: `${req.body.dataSource} reading: ${anomaly.param} measured ${anomaly.observed} (limit ${anomaly.threshold}).`,
          type: req.body.dataSource === 'MANUAL' ? 'MANUAL_ENTRY_ANOMALY' : 'THRESHOLD_EXCEEDED',
          triggeredParameter: anomaly.param,
          observedValue: anomaly.observed,
          thresholdValue: anomaly.threshold,
          severity: status,
          status: 'OPEN',
          recommendedAction: anomaly.action,
        });
        if (io) io.emit('alert:new', createdAlert);
      }
    }

    if (io) {
      io.emit('sensor:update', { reading, motorStatus: status, healthScore });
    }

    res.status(201).json({
      reading,
      motorStatus: status,
      healthScore,
      safetyDecision,
      alert: createdAlert,
    });
  } catch (err) {
    next(err);
  }
}

export async function getLatestReadings(_req, res, next) {
  try {
    const readings = await SensorReading.aggregate([
      { $sort: { timestamp: -1 } },
      { $group: { _id: '$motorId', doc: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$doc' } },
      { $sort: { motorId: 1 } },
    ]);
    res.json({ readings });
  } catch (err) {
    next(err);
  }
}

export async function getMotorHistory(req, res, next) {
  try {
    const motorId = req.params.motorId.toUpperCase();
    const range = String(req.query.range || 'all');
    const source = req.query.source ? String(req.query.source).toUpperCase() : 'ALL';
    const startDate = req.query.startDate ? new Date(String(req.query.startDate)) : null;
    const endDate = req.query.endDate ? new Date(String(req.query.endDate)) : null;
    const limit = Math.min(500, Math.max(10, Number(req.query.limit) || 120));

    const filter = { motorId };

    if (source !== 'ALL') {
      filter.dataSource = source;
    }

    if (startDate || endDate) {
      filter.timestamp = {};
      if (startDate && !Number.isNaN(startDate.getTime())) {
        filter.timestamp.$gte = startDate;
      }
      if (endDate && !Number.isNaN(endDate.getTime())) {
        filter.timestamp.$lte = endDate;
      }
    } else if (RANGE_MS[range]) {
      filter.timestamp = { $gte: new Date(Date.now() - RANGE_MS[range]) };
    }

    const readings = await SensorReading.find(filter)
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.json({ readings: readings.reverse() });
  } catch (err) {
    next(err);
  }
}

export async function replayMotorHistory(req, res, next) {
  try {
    const motorId = req.params.motorId.toUpperCase();
    const limit = Math.min(100, Math.max(5, Number(req.query.limit) || 40));

    const readings = await SensorReading.find({ motorId })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.json({ readings: readings.reverse() });
  } catch (err) {
    next(err);
  }
}
