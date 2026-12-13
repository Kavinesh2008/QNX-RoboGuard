import { z } from 'zod';
import { Alert } from '../models/Alert.js';

export const createAlertSchema = z.object({
  motorId: z.string().min(2).max(32),
  title: z.string().min(3).max(160),
  description: z.string().min(3).max(500),
  type: z.string().optional(),
  severity: z.enum(['INFO', 'WARNING', 'CRITICAL']),
  recommendedAction: z.string().optional(),
});

export async function getAlerts(req, res, next) {
  try {
    const { severity, status, motorId, search, limit = 100 } = req.query;
    const filter = {};
    if (severity && severity !== 'ALL') filter.severity = String(severity).toUpperCase();
    if (status && status !== 'ALL') filter.status = String(status).toUpperCase();
    if (motorId && motorId !== 'ALL') filter.motorId = String(motorId).toUpperCase();
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      filter.$or = [
        { title: regex },
        { motorId: regex },
        { motorName: regex },
        { description: regex },
      ];
    }

    const alerts = await Alert.find(filter)
      .sort({ createdAt: -1 })
      .limit(Math.min(300, Number(limit) || 100))
      .lean();

    res.json({ alerts });
  } catch (err) {
    next(err);
  }
}

export async function createAlert(req, res, next) {
  try {
    const alert = await Alert.create({
      ...req.body,
      motorId: req.body.motorId.toUpperCase(),
    });
    const io = req.app.get('io');
    if (io) io.emit('alert:new', alert);
    res.status(201).json({ alert });
  } catch (err) {
    next(err);
  }
}

export async function acknowledgeAlert(req, res, next) {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: 'ACKNOWLEDGED',
          acknowledgedAt: new Date(),
          acknowledgedBy: req.user?.email || 'operator',
        },
      },
      { new: true }
    );
    if (!alert) return res.status(404).json({ message: 'Alert not found.' });
    res.json({ alert });
  } catch (err) {
    next(err);
  }
}

export async function resolveAlert(req, res, next) {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status: 'RESOLVED',
          resolvedAt: new Date(),
          resolvedBy: req.user?.email || 'operator',
        },
      },
      { new: true }
    );
    if (!alert) return res.status(404).json({ message: 'Alert not found.' });
    res.json({ alert });
  } catch (err) {
    next(err);
  }
}
