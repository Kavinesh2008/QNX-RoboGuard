/**
 * Deterministic motor health score (0-100), operating status, and primary anomaly
 * detector based on sensor readings and configured motor thresholds.
 */
export function evaluateMotorTelemetry(reading, thresholds = {}) {
  const vibMax = thresholds.vibrationMax ?? 4.5;
  const tempMax = thresholds.temperatureMax ?? 75;
  const speedMin = thresholds.speedMin ?? 900;
  const speedMax = thresholds.speedMax ?? 1850;
  const currentMax = thresholds.currentMax ?? 20;

  let penalty = 0;

  if (reading.vibration > vibMax * 1.4) penalty += 40;
  else if (reading.vibration > vibMax) penalty += 22;
  else if (reading.vibration > vibMax * 0.75) penalty += 8;

  if (reading.temperature > tempMax + 15) penalty += 35;
  else if (reading.temperature > tempMax) penalty += 20;
  else if (reading.temperature > tempMax - 10) penalty += 8;

  if (reading.current > currentMax * 1.3) penalty += 30;
  else if (reading.current > currentMax) penalty += 18;
  else if (reading.current > currentMax * 0.85) penalty += 6;

  if (reading.speed < speedMin * 0.7 || reading.speed > speedMax * 1.15) penalty += 25;
  else if (reading.speed < speedMin || reading.speed > speedMax) penalty += 12;

  const healthScore = Math.max(0, Math.min(100, Math.round(100 - penalty)));

  let status = 'HEALTHY';
  if (healthScore < 55) status = 'CRITICAL';
  else if (healthScore < 80) status = 'WARNING';

  return { healthScore, status };
}

export function detectPrimaryAnomaly(vals, thresholds = {}) {
  const vibMax = thresholds.vibrationMax ?? 4.5;
  const tempMax = thresholds.temperatureMax ?? 75;
  const currentMax = thresholds.currentMax ?? 20;
  const speedMin = thresholds.speedMin ?? 900;
  const speedMax = thresholds.speedMax ?? 1850;

  if (vals.vibration > vibMax) {
    return {
      param: 'Vibration',
      observed: `${vals.vibration.toFixed(2)} mm/s`,
      threshold: `≤ ${vibMax} mm/s`,
      action: 'Inspect shaft alignment, mounting bolts, and bearing wear.',
    };
  }
  if (vals.temperature > tempMax) {
    return {
      param: 'Temperature',
      observed: `${vals.temperature.toFixed(1)} °C`,
      threshold: `≤ ${tempMax} °C`,
      action: 'Verify cooling fan airflow, duty cycle, and stator winding insulation.',
    };
  }
  if (vals.current > currentMax) {
    return {
      param: 'Phase Current',
      observed: `${vals.current.toFixed(2)} A`,
      threshold: `≤ ${currentMax} A`,
      action: 'Check mechanical load jam, drive inverter stage, and phase balance.',
    };
  }
  if (vals.speed < speedMin || vals.speed > speedMax) {
    return {
      param: 'Rotor Speed',
      observed: `${Math.round(vals.speed)} RPM`,
      threshold: `${speedMin}–${speedMax} RPM`,
      action: 'Check encoder feedback loop and servo drive speed reference.',
    };
  }
  return {
    param: 'Multi-Parameter',
    observed: `Vib ${vals.vibration.toFixed(2)}, Temp ${vals.temperature.toFixed(1)}°C`,
    threshold: 'Nominal envelope',
    action: 'Monitor telemetry trend and schedule preventive inspection.',
  };
}
