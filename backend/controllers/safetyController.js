import { z } from 'zod';
import { Motor } from '../models/Motor.js';
import { SafetyDecision } from '../models/SafetyDecision.js';
import { qnxAdapter } from '../services/qnxAdapter.js';
import { evaluateMotorTelemetry } from '../utils/healthCalculator.js';

export const safetyEvaluateSchema = z.object({
  motorId: z.string().min(2).max(32),
  vibration: z.number().min(0).max(100),
  temperature: z.number().min(-40).max(250),
  speed: z.number().min(0).max(10000),
  current: z.number().min(0).max(500),
});

export async function evaluateSafety(req, res, next) {
  try {
    const motorId = req.body.motorId.toUpperCase();
    const motor = await Motor.findOne({ motorId });
    const { healthScore } = evaluateMotorTelemetry(req.body, motor?.thresholds);
    const io = req.app.get('io');

    const decision = await qnxAdapter.evaluateSafety(
      { ...req.body, motorId, healthScore },
      io
    );
    res.status(201).json({ decision });
  } catch (err) {
    next(err);
  }
}

export async function getSafetyDecisions(req, res, next) {
  try {
    const { motorId, limit = 50 } = req.query;
    const filter = {};
    if (motorId && motorId !== 'ALL') {
      filter.motorId = String(motorId).toUpperCase();
    }
    const decisions = await SafetyDecision.find(filter)
      .sort({ timestamp: -1 })
      .limit(Math.min(200, Number(limit) || 50))
      .lean();
    res.json({ decisions });
  } catch (err) {
    next(err);
  }
}
