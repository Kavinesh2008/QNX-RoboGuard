import { env } from '../config/env.js';

export async function checkMlServiceHealth() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch(`${env.mlServiceUrl}/health`, {
      signal: controller.signal,
    });
    if (!res.ok) return { online: false, status: 'UNAVAILABLE' };
    const data = await res.json();
    return { online: true, status: 'ONLINE', details: data };
  } catch {
    return { online: false, status: 'UNAVAILABLE' };
  } finally {
    clearTimeout(timer);
  }
}

export async function requestMlPrediction(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.mlTimeoutMs);

  try {
    const res = await fetch(`${env.mlServiceUrl}/predict`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.detail || 'ML service returned an error.');
      err.statusCode = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.statusCode) throw err;
    const unavailable = new Error(
      `Python AI/ML service is unavailable at ${env.mlServiceUrl}. Start ml-service to run predictions.`
    );
    unavailable.statusCode = 503;
    throw unavailable;
  } finally {
    clearTimeout(timer);
  }
}

export async function getMlModelInfo() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.mlTimeoutMs);

  try {
    const res = await fetch(`${env.mlServiceUrl}/model-info`, {
      signal: controller.signal,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.detail || 'Unable to fetch ML model info.');
      err.statusCode = res.status;
      throw err;
    }
    return data;
  } catch (err) {
    if (err.statusCode) throw err;
    const unavailable = new Error(
      `Python AI/ML service is unavailable at ${env.mlServiceUrl}.`
    );
    unavailable.statusCode = 503;
    throw unavailable;
  } finally {
    clearTimeout(timer);
  }
}
