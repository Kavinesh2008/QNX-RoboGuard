import { z } from 'zod';
import { Motor } from '../models/Motor.js';
import { SensorReading } from '../models/SensorReading.js';
import { Prediction } from '../models/Prediction.js';
import { getMlModelInfo, requestMlPrediction } from '../services/mlClient.js';

export const predictRequestSchema = z.object({
  motorId: z.string().min(2).max(32),
  readingId: z.string().optional(),
  vibration: z.number().finite().min(0).max(100).optional(),
  temperature: z.number().finite().min(-40).max(250).optional(),
  speed: z.number().finite().min(0).max(10000).optional(),
  current: z.number().finite().min(0).max(500).optional(),
});

export async function generatePrediction(req, res, next) {
  try {
    const motorId = req.body.motorId.toUpperCase();
    const motor = await Motor.findOne({ motorId });
    if (!motor) {
      return res.status(404).json({ message: `Motor ${motorId} not found.` });
    }

    let sourceReadingId = null;
    let sourceDataSource = 'MANUAL_TEST';
    let features = {
      vibration: req.body.vibration,
      temperature: req.body.temperature,
      speed: req.body.speed,
      current: req.body.current,
    };

    if (req.body.readingId) {
      const selected = await SensorReading.findOne({
        _id: req.body.readingId,
        motorId,
      }).lean();
      if (!selected) {
        return res.status(404).json({ message: 'Selected sensor reading not found for this motor.' });
      }
      sourceReadingId = selected._id;
      sourceDataSource = selected.dataSource;
      features = {
        vibration: selected.vibration,
        temperature: selected.temperature,
        speed: selected.speed,
        current: selected.current,
      };
    } else if (
      features.vibration === undefined ||
      features.temperature === undefined ||
      features.speed === undefined ||
      features.current === undefined
    ) {
      const latest = await SensorReading.findOne({ motorId }).sort({ timestamp: -1 }).lean();
      if (!latest) {
        return res.status(400).json({
          message: `No saved sensor readings available for ${motorId}. Add a manual sensor reading or enter test values.`,
        });
      }
      sourceReadingId = latest._id;
      sourceDataSource = latest.dataSource;
      features = {
        vibration: features.vibration ?? latest.vibration,
        temperature: features.temperature ?? latest.temperature,
        speed: features.speed ?? latest.speed,
        current: features.current ?? latest.current,
      };
    }

    const mlResult = await requestMlPrediction(features);

    const prediction = await Prediction.create({
      motorId,
      predictedCondition: mlResult.predictedCondition,
      faultCategory: mlResult.faultCategory,
      severity: mlResult.severity,
      confidence: mlResult.confidence,
      healthScore: mlResult.healthScore,
      inputSnapshot: features,
      featureContributions: mlResult.featureContributions || [],
      modelVersion: mlResult.modelVersion,
      sourceReadingId,
      sourceDataSource,
      timestamp: new Date(),
    });

    const io = req.app.get('io');
    if (io) io.emit('prediction:new', prediction);

    res.status(201).json({ prediction });
  } catch (err) {
    next(err);
  }
}

export async function getPredictions(req, res, next) {
  try {
    const { motorId, limit = 50 } = req.query;
    const filter = {};
    if (motorId && motorId !== 'ALL') {
      filter.motorId = String(motorId).toUpperCase();
    }
    const predictions = await Prediction.find(filter)
      .sort({ timestamp: -1 })
      .limit(Math.min(200, Number(limit) || 50))
      .lean();
    res.json({ predictions });
  } catch (err) {
    next(err);
  }
}

export async function getModelEvaluation(_req, res, next) {
  try {
    const info = await getMlModelInfo();
    res.json(info);
  } catch (err) {
    next(err);
  }
}
