import { z } from 'zod';
import { Motor } from '../models/Motor.js';
import { SensorReading } from '../models/SensorReading.js';
import { SystemLog } from '../models/SystemLog.js';

const thresholdsSchema = z
  .object({
    vibrationMax: z.number().positive().max(100).optional(),
    temperatureMax: z.number().positive().max(250).optional(),
    speedMin: z.number().nonnegative().max(10000).optional(),
    speedMax: z.number().positive().max(10000).optional(),
    currentMax: z.number().positive().max(500).optional(),
  })
  .refine(
    (t) => t.speedMin === undefined || t.speedMax === undefined || t.speedMin < t.speedMax,
    { message: 'speedMin must be less than speedMax' }
  );

export const motorCreateSchema = z.object({
  motorId: z.string().min(2).max(32),
  name: z.string().min(2).max(100),
  type: z.string().min(2).max(80).default('AC Servo Motor'),
  location: z.string().min(2).max(120),
  description: z.string().max(500).optional(),
  status: z.enum(['HEALTHY', 'WARNING', 'CRITICAL', 'OFFLINE']).optional(),
  installationDate: z.string().optional(),
  thresholds: thresholdsSchema.optional(),
});

export const motorUpdateSchema = motorCreateSchema.partial();

export async function getMotors(req, res, next) {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status && status !== 'ALL') {
      filter.status = String(status).toUpperCase();
    }
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [{ motorId: regex }, { name: regex }, { location: regex }, { type: regex }];
    }

    const motors = await Motor.find(filter).sort({ motorId: 1 }).lean();

    // Fetch latest reading per motor cleanly
    const motorIds = motors.map((m) => m.motorId);
    const latestReadings = await SensorReading.aggregate([
      { $match: { motorId: { $in: motorIds } } },
      { $sort: { timestamp: -1 } },
      { $group: { _id: '$motorId', doc: { $first: '$$ROOT' } } },
    ]);
    const readingMap = new Map(latestReadings.map((r) => [r._id, r.doc]));

    const enriched = motors.map((m) => ({
      ...m,
      latestReading: readingMap.get(m.motorId) || null,
    }));

    res.json({ motors: enriched });
  } catch (err) {
    next(err);
  }
}

export async function getMotorById(req, res, next) {
  try {
    const motorId = req.params.motorId.toUpperCase();
    const motor = await Motor.findOne({ motorId }).lean();
    if (!motor) {
      return res.status(404).json({ message: `Motor ${motorId} not found.` });
    }
    const latestReading = await SensorReading.findOne({ motorId }).sort({ timestamp: -1 }).lean();
    res.json({ motor: { ...motor, latestReading } });
  } catch (err) {
    next(err);
  }
}

export async function createMotor(req, res, next) {
  try {
    const payload = {
      ...req.body,
      motorId: req.body.motorId.toUpperCase(),
    };
    const motor = await Motor.create(payload);
    await SystemLog.create({
      component: 'AUDIT',
      level: 'INFO',
      actor: req.user?.email || 'system',
      message: `Registered asset ${motor.motorId} (${motor.name}) at ${motor.location}`,
    });
    res.status(201).json({ motor });
  } catch (err) {
    next(err);
  }
}

export async function updateMotor(req, res, next) {
  try {
    const motorId = req.params.motorId.toUpperCase();
    const updates = { ...req.body };
    delete updates.motorId;

    const motor = await Motor.findOneAndUpdate(
      { motorId },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!motor) {
      return res.status(404).json({ message: `Motor ${motorId} not found.` });
    }
    await SystemLog.create({
      component: 'AUDIT',
      level: 'INFO',
      actor: req.user?.email || 'system',
      message: `Updated configuration/thresholds for ${motorId}`,
    });
    res.json({ motor });
  } catch (err) {
    next(err);
  }
}

export async function deleteMotor(req, res, next) {
  try {
    const motorId = req.params.motorId.toUpperCase();
    const motor = await Motor.findOneAndDelete({ motorId });
    if (!motor) {
      return res.status(404).json({ message: `Motor ${motorId} not found.` });
    }
    await SystemLog.create({
      component: 'AUDIT',
      level: 'WARN',
      actor: req.user?.email || 'system',
      message: `Deleted asset ${motorId} (historical telemetry preserved)`,
    });
    res.json({ message: `Motor ${motorId} deleted.` });
  } catch (err) {
    next(err);
  }
}
