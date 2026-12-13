import { sensorSimulator } from '../services/sensorSimulator.js';

export function getSimulatorStatus(_req, res) {
  res.json(sensorSimulator.getStatus());
}

export function startSimulator(_req, res) {
  res.json(sensorSimulator.start());
}

export function pauseSimulator(_req, res) {
  res.json(sensorSimulator.pause());
}

export function resumeSimulator(_req, res) {
  res.json(sensorSimulator.resume());
}

export function stopSimulator(_req, res) {
  res.json(sensorSimulator.stop());
}

export function setScenario(req, res, next) {
  try {
    const { motorId, scenario } = req.body;
    if (!motorId || !scenario) {
      return res.status(400).json({ message: 'motorId and scenario are required.' });
    }
    res.json(sensorSimulator.setScenario(motorId, scenario));
  } catch (err) {
    err.statusCode = 400;
    next(err);
  }
}

export function setSimulatorConfig(req, res) {
  const { intervalMs } = req.body;
  res.json(sensorSimulator.setIntervalMs(intervalMs));
}

export async function clearSimulatorDemoData(req, res, next) {
  try {
    const result = await sensorSimulator.clearDemoData(req.user?.email || 'admin');
    res.json(result);
  } catch (err) {
    next(err);
  }
}
