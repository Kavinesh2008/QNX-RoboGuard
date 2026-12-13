import { qnxAdapter } from '../services/qnxAdapter.js';
import { SystemLog } from '../models/SystemLog.js';
import { SafetyDecision } from '../models/SafetyDecision.js';

export async function getQnxStatus(_req, res, next) {
  try {
    const recentDecisions = await SafetyDecision.find()
      .sort({ timestamp: -1 })
      .limit(15)
      .lean();
    res.json({
      ...qnxAdapter.getStatus(),
      recentDecisions,
    });
  } catch (err) {
    next(err);
  }
}

export async function getQnxLogs(req, res, next) {
  try {
    const limit = Math.min(200, Number(req.query.limit) || 80);
    const logs = await SystemLog.find().sort({ timestamp: -1 }).limit(limit).lean();
    res.json({ logs });
  } catch (err) {
    next(err);
  }
}

export async function setQnxMode(req, res, next) {
  try {
    const { mode } = req.body;
    const status = await qnxAdapter.setMode(mode);
    res.json(status);
  } catch (err) {
    err.statusCode = 400;
    next(err);
  }
}

export async function pingQnx(_req, res, next) {
  try {
    const result = await qnxAdapter.pingLiveEngine();
    res.json(result);
  } catch (err) {
    next(err);
  }
}
