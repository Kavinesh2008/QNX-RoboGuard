import net from 'net';
import { env } from '../config/env.js';
import { SafetyDecision } from '../models/SafetyDecision.js';
import { SystemLog } from '../models/SystemLog.js';

/**
 * QNX 8.0 Native Safety Engine Adapter
 *
 * Strictly separates:
 * - SIMULATION: Windows/host-side demonstration safety rule evaluator.
 * - QNX_LIVE: Real TCP/JSON IPC communication with the native QNX 8.0 C/C++ process.
 */
class QnxAdapter {
  constructor() {
    this.mode = env.qnxMode; // 'SIMULATION' | 'QNX_LIVE'
    this.host = env.qnxHost;
    this.port = env.qnxPort;
    this.connected = false;
    this.qnxVersion = null;
    this.lastCommunication = null;
    this.eventsProcessed = 0;
    this.totalLatencyMs = 0;
    this.lastError = null;
  }

  getStatus() {
    const avgLatencyMs =
      this.mode === 'QNX_LIVE' && this.eventsProcessed > 0
        ? Number((this.totalLatencyMs / this.eventsProcessed).toFixed(2))
        : null;

    return {
      mode: this.mode,
      connected: this.mode === 'QNX_LIVE' ? this.connected : false,
      version: this.mode === 'QNX_LIVE' ? this.qnxVersion : null,
      status:
        this.mode === 'QNX_LIVE'
          ? this.connected
            ? 'QNX_NATIVE_CONNECTED'
            : 'QNX_NATIVE_UNREACHABLE'
          : 'HOST_SIMULATION_ACTIVE',
      host: this.host,
      port: this.port,
      lastCommunication: this.lastCommunication,
      eventsProcessed: this.eventsProcessed,
      avgLatencyMs,
      lastError: this.lastError,
    };
  }

  async setMode(newMode) {
    if (newMode !== 'SIMULATION' && newMode !== 'QNX_LIVE') {
      throw new Error('Invalid mode. Must be SIMULATION or QNX_LIVE.');
    }
    this.mode = newMode;
    this.lastError = null;
    if (newMode === 'SIMULATION') {
      this.connected = false;
      this.qnxVersion = null;
    } else {
      await this.pingLiveEngine().catch(() => {});
    }

    await SystemLog.create({
      component: 'QNX_ENGINE',
      level: 'INFO',
      message: `Execution mode switched to ${newMode}`,
      executionMode: newMode,
    });

    return this.getStatus();
  }

  /**
   * Sends a JSON command over TCP to the native QNX 8.0 C/C++ process.
   */
  _sendTcpCommand(payload, timeoutMs = 2000) {
    return new Promise((resolve, reject) => {
      const client = new net.Socket();
      let buffer = '';
      const start = performance.now();

      client.setTimeout(timeoutMs);

      client.connect(this.port, this.host, () => {
        client.write(JSON.stringify(payload) + '\n');
      });

      client.on('data', (chunk) => {
        buffer += chunk.toString('utf8');
        const newlineIdx = buffer.indexOf('\n');
        if (newlineIdx !== -1) {
          const line = buffer.slice(0, newlineIdx).trim();
          client.destroy();
          try {
            const parsed = JSON.parse(line);
            const rttMs = Number((performance.now() - start).toFixed(3));
            resolve({ response: parsed, rttMs });
          } catch (err) {
            reject(new Error('Invalid JSON response from QNX native engine'));
          }
        }
      });

      client.on('timeout', () => {
        client.destroy();
        reject(new Error(`QNX engine connection timed out (${this.host}:${this.port})`));
      });

      client.on('error', (err) => {
        client.destroy();
        reject(new Error(`QNX engine unreachable (${this.host}:${this.port}): ${err.message}`));
      });
    });
  }

  async pingLiveEngine() {
    if (this.mode !== 'QNX_LIVE') {
      return {
        reachable: false,
        mode: this.mode,
        message: 'Currently in SIMULATION mode. Switch to QNX_LIVE to ping native QNX process.',
      };
    }

    try {
      const { response, rttMs } = await this._sendTcpCommand({ command: 'PING' });
      this.connected = true;
      this.qnxVersion = response.qnxVersion || null;
      this.lastCommunication = new Date().toISOString();
      this.lastError = null;
      return { reachable: true, rttMs, response };
    } catch (err) {
      this.connected = false;
      this.qnxVersion = null;
      this.lastError = err.message;
      await SystemLog.create({
        component: 'QNX_ENGINE',
        level: 'WARN',
        message: err.message,
        executionMode: 'QNX_LIVE',
      });
      return { reachable: false, error: err.message };
    }
  }

  /**
   * Deterministic host-side simulation rule evaluator (clearly tagged SIMULATION).
   */
  _evaluateSimulatedRules(input) {
    const { vibration, temperature, speed, current } = input;

    if (vibration >= 7.0 || temperature >= 90 || current >= 26 || speed > 2100) {
      return {
        decision: 'EMERGENCY_STOP',
        reason: 'SIMULATION: Critical safety envelope exceeded (vibration/temp/current/speed).',
      };
    }
    if (vibration >= 5.0 || temperature >= 80 || current >= 22) {
      return {
        decision: 'REDUCE_LOAD',
        reason: 'SIMULATION: High mechanical/thermal load detected; derating recommended.',
      };
    }
    if (vibration >= 3.8 || temperature >= 70 || current >= 18 || speed < 900) {
      return {
        decision: 'WARNING',
        reason: 'SIMULATION: Sensor readings approaching upper operating thresholds.',
      };
    }
    return {
      decision: 'CONTINUE',
      reason: 'SIMULATION: All monitored parameters within nominal operating envelope.',
    };
  }

  async evaluateSafety(input, io = null) {
    const { motorId, vibration, temperature, speed, current, healthScore } = input;
    let decision;
    let reason;
    let latencyMs = null;

    if (this.mode === 'QNX_LIVE') {
      try {
        const { response, rttMs } = await this._sendTcpCommand({
          command: 'EVALUATE_SAFETY',
          motorId,
          vibration,
          temperature,
          speed,
          current,
        });
        this.connected = true;
        this.qnxVersion = response.qnxVersion || this.qnxVersion;
        this.lastCommunication = new Date().toISOString();
        this.lastError = null;

        decision = response.decision;
        reason = response.reason || 'Evaluated by native QNX 8.0 safety engine.';
        latencyMs = response.processingLatencyMs ?? rttMs;
        this.totalLatencyMs += latencyMs;
      } catch (err) {
        this.connected = false;
        this.lastError = err.message;
        await SystemLog.create({
          component: 'QNX_ENGINE',
          level: 'ERROR',
          message: `QNX_LIVE evaluation failed for ${motorId}: ${err.message}`,
          executionMode: 'QNX_LIVE',
        });
        const error = new Error(err.message);
        error.statusCode = 503;
        throw error;
      }
    } else {
      const sim = this._evaluateSimulatedRules(input);
      decision = sim.decision;
      reason = sim.reason;
      this.lastCommunication = new Date().toISOString();
    }

    this.eventsProcessed += 1;

    const record = await SafetyDecision.create({
      motorId,
      decision,
      reason,
      inputSnapshot: { vibration, temperature, speed, current, healthScore },
      executionMode: this.mode,
      latencyMs,
    });

    await SystemLog.create({
      component: 'QNX_ENGINE',
      level: decision === 'EMERGENCY_STOP' ? 'WARN' : 'INFO',
      message: `${motorId} -> ${decision} (${reason})`,
      executionMode: this.mode,
    });

    if (io) {
      io.emit('safety:decision', record);
    }

    return record;
  }
}

export const qnxAdapter = new QnxAdapter();
