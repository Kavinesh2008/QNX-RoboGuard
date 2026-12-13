import { Motor } from '../models/Motor.js';
import { Alert } from '../models/Alert.js';
import { Prediction } from '../models/Prediction.js';
import { SafetyDecision } from '../models/SafetyDecision.js';
import { SensorReading } from '../models/SensorReading.js';
import { SystemLog } from '../models/SystemLog.js';
import { isDbConnected } from '../config/db.js';
import { checkMlServiceHealth } from '../services/mlClient.js';
import { qnxAdapter } from '../services/qnxAdapter.js';
import { sensorSimulator } from '../services/sensorSimulator.js';

function getMainAbnormalParam(reading, thresholds = {}) {
  if (!reading) return { param: 'Telemetry', detail: 'No recent reading', action: 'Verify sensor link' };
  const vibMax = thresholds.vibrationMax ?? 4.5;
  const tempMax = thresholds.temperatureMax ?? 75;
  const currentMax = thresholds.currentMax ?? 20;
  const speedMin = thresholds.speedMin ?? 900;
  const speedMax = thresholds.speedMax ?? 1850;

  if (reading.vibration > vibMax) {
    return {
      param: 'Vibration',
      detail: `${reading.vibration.toFixed(2)} mm/s (limit ${vibMax})`,
      action: 'Inspect bearings, shaft alignment & mounting bolts',
    };
  }
  if (reading.temperature > tempMax) {
    return {
      param: 'Temperature',
      detail: `${reading.temperature.toFixed(1)} °C (limit ${tempMax}°C)`,
      action: 'Check cooling airflow & stator winding load',
    };
  }
  if (reading.current > currentMax) {
    return {
      param: 'Phase Current',
      detail: `${reading.current.toFixed(2)} A (limit ${currentMax} A)`,
      action: 'Inspect mechanical load resistance & inverter drive',
    };
  }
  if (reading.speed < speedMin || reading.speed > speedMax) {
    return {
      param: 'Rotor Speed',
      detail: `${Math.round(reading.speed)} RPM (${speedMin}–${speedMax})`,
      action: 'Check encoder feedback & speed controller',
    };
  }
  return {
    param: 'Health Score',
    detail: `${reading.healthScore ?? '--'}%`,
    action: 'Review unit telemetry and run AI diagnostics',
  };
}

export async function getDashboardSummary(_req, res, next) {
  try {
    const [
      motors,
      activeAlerts,
      predictedFaults,
      recentAlerts,
      recentPredictions,
      recentDecisions,
      recentAuditLogs,
    ] = await Promise.all([
      Motor.find().sort({ motorId: 1 }).lean(),
      Alert.countDocuments({ status: { $in: ['OPEN', 'ACKNOWLEDGED'] } }),
      Prediction.countDocuments({ predictedCondition: { $in: ['ABNORMAL', 'CRITICAL'] } }),
      Alert.find({ status: { $in: ['OPEN', 'ACKNOWLEDGED'] } })
        .sort({ createdAt: -1 })
        .limit(6)
        .lean(),
      Prediction.find().sort({ timestamp: -1 }).limit(15).lean(),
      SafetyDecision.find().sort({ timestamp: -1 }).limit(8).lean(),
      SystemLog.find({ component: 'AUDIT' }).sort({ timestamp: -1 }).limit(5).lean(),
    ]);

    const motorIds = motors.map((m) => m.motorId);
    const latestReadings = await SensorReading.aggregate([
      { $match: { motorId: { $in: motorIds } } },
      { $sort: { timestamp: -1 } },
      { $group: { _id: '$motorId', doc: { $first: '$$ROOT' } } },
    ]);
    const readingMap = new Map(latestReadings.map((r) => [r._id, r.doc]));

    const predByMotor = new Map();
    for (const p of recentPredictions) {
      if (!predByMotor.has(p.motorId)) predByMotor.set(p.motorId, p);
    }

    const enrichedMotors = motors.map((m) => ({
      ...m,
      latestReading: readingMap.get(m.motorId) || null,
    }));

    const totalMotors = motors.length;
    const healthyMotors = motors.filter((m) => m.status === 'HEALTHY').length;
    const warningMotors = motors.filter((m) => m.status === 'WARNING').length;
    const criticalMotors = motors.filter((m) => m.status === 'CRITICAL').length;
    const attentionMotors = warningMotors + criticalMotors;
    const staleThresholdMs = 15 * 60 * 1000;
    const nowMs = Date.now();
    const staleOrMissingMotors = enrichedMotors.filter(
      (m) =>
        !m.latestReading ||
        nowMs - new Date(m.latestReading.timestamp).getTime() > staleThresholdMs
    ).length;

    const measuredMotors = enrichedMotors.filter((m) => m.healthScore != null && m.latestReading);
    const avgHealthScore =
      measuredMotors.length > 0
        ? Math.round(
            measuredMotors.reduce((acc, m) => acc + Number(m.healthScore || 0), 0) /
              measuredMotors.length
          )
        : 0;

    // Priority attention list: CRITICAL first, then WARNING
    const priorityMotors = enrichedMotors
      .filter((m) => m.status === 'CRITICAL' || m.status === 'WARNING')
      .sort((a, b) => {
        if (a.status === 'CRITICAL' && b.status !== 'CRITICAL') return -1;
        if (b.status === 'CRITICAL' && a.status !== 'CRITICAL') return 1;
        return (a.healthScore || 0) - (b.healthScore || 0);
      })
      .map((m) => {
        const abnormal = getMainAbnormalParam(m.latestReading, m.thresholds);
        const aiPred = predByMotor.get(m.motorId) || null;
        return {
          motorId: m.motorId,
          name: m.name,
          location: m.location,
          status: m.status,
          healthScore: m.healthScore,
          abnormalParameter: abnormal.param,
          abnormalDetail: abnormal.detail,
          recommendedAction: abnormal.action,
          aiPrediction: aiPred
            ? {
                condition: aiPred.predictedCondition,
                faultCategory: aiPred.faultCategory,
                confidence: aiPred.confidence,
              }
            : null,
          timestamp: m.latestReading?.timestamp || m.createdAt,
        };
      });

    // Unified operational activity feed
    const activity = [
      ...recentAlerts.map((a) => ({
        id: `alert-${a._id}`,
        kind: 'ALERT',
        title: a.title,
        motorId: a.motorId,
        status: a.status,
        severity: a.severity,
        timestamp: a.createdAt,
      })),
      ...recentPredictions.slice(0, 5).map((p) => ({
        id: `pred-${p._id}`,
        kind: 'PREDICTION',
        title: `AI: ${p.faultCategory} (${Math.round(p.confidence * 100)}%)`,
        motorId: p.motorId,
        status: p.predictedCondition,
        severity: p.severity,
        timestamp: p.timestamp,
      })),
      ...recentDecisions.slice(0, 5).map((d) => ({
        id: `dec-${d._id}`,
        kind: 'SAFETY',
        title: `Safety: ${d.decision} (${d.executionMode})`,
        motorId: d.motorId,
        status: d.decision,
        severity: d.decision === 'EMERGENCY_STOP' ? 'CRITICAL' : d.decision === 'CONTINUE' ? 'INFO' : 'WARNING',
        timestamp: d.timestamp,
      })),
      ...recentAuditLogs.map((l) => ({
        id: `audit-${l._id}`,
        kind: 'CONFIG',
        title: l.message,
        motorId: l.actor || 'admin',
        status: 'LOGGED',
        severity: 'INFO',
        timestamp: l.timestamp,
      })),
    ]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10);

    res.json({
      totals: {
        totalMotors,
        healthyMotors,
        warningMotors,
        criticalMotors,
        attentionMotors,
        staleOrMissingMotors,
        avgHealthScore,
        activeAlerts,
        predictedFaults,
      },
      priorityMotors,
      recentAlerts,
      motors: enrichedMotors,
      recentActivity: activity,
    });
  } catch (err) {
    next(err);
  }
}

export async function getSystemDiagnostics(_req, res, next) {
  try {
    const [mlHealth, logs] = await Promise.all([
      checkMlServiceHealth(),
      SystemLog.find().sort({ timestamp: -1 }).limit(80).lean(),
    ]);

    res.json({
      backend: 'ONLINE',
      database: isDbConnected() ? 'CONNECTED' : 'DISCONNECTED',
      mlService: mlHealth.status,
      mlDetails: mlHealth.details || null,
      qnxEngine: qnxAdapter.getStatus(),
      simulator: sensorSimulator.getStatus(),
      logs,
    });
  } catch (err) {
    next(err);
  }
}

export async function getAnalyticsTrends(req, res, next) {
  try {
    const range = String(req.query.range || '24h');
    const motorId = req.query.motorId ? String(req.query.motorId).toUpperCase() : null;
    const rangeHours = range === '7d' ? 168 : range === '1h' ? 1 : 24;
    const since = new Date(Date.now() - rangeHours * 60 * 60 * 1000);

    const readingMatch = { timestamp: { $gte: since } };
    const predMatch = { timestamp: { $gte: since } };
    const alertMatch = { createdAt: { $gte: since } };
    if (motorId && motorId !== 'ALL') {
      readingMatch.motorId = motorId;
      predMatch.motorId = motorId;
      alertMatch.motorId = motorId;
    }

    const [readings, alertsBySeverity, faultDistribution, recurringFaults, motors] = await Promise.all([
      SensorReading.find(readingMatch).sort({ timestamp: 1 }).limit(300).lean(),
      Alert.aggregate([
        { $match: alertMatch },
        { $group: { _id: '$severity', count: { $sum: 1 } } },
      ]),
      Prediction.aggregate([
        { $match: predMatch },
        { $group: { _id: '$faultCategory', count: { $sum: 1 } } },
      ]),
      Prediction.aggregate([
        { $match: { ...predMatch, predictedCondition: { $in: ['WARNING', 'ABNORMAL', 'CRITICAL'] } } },
        { $group: { _id: { motorId: '$motorId', category: '$faultCategory' }, count: { $sum: 1 }, lastSeen: { $max: '$timestamp' } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
      ]),
      Motor.find().select('motorId name healthScore status location').lean(),
    ]);

    res.json({
      range,
      trends: readings.map((r) => ({
        timestamp: r.timestamp,
        motorId: r.motorId,
        vibration: r.vibration,
        temperature: r.temperature,
        speed: r.speed,
        current: r.current,
        healthScore: r.healthScore ?? 0,
      })),
      alertsBySeverity: alertsBySeverity.map((a) => ({ severity: a._id, count: a.count })),
      faultDistribution: faultDistribution.map((f) => ({ category: f._id, count: f.count })),
      recurringFaults: recurringFaults.map((rf) => ({
        motorId: rf._id.motorId,
        faultCategory: rf._id.category,
        occurrences: rf.count,
        lastSeen: rf.lastSeen,
      })),
      motorComparison: motors,
    });
  } catch (err) {
    next(err);
  }
}
