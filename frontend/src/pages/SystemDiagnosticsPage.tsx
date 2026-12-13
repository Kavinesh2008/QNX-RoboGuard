import React, { useEffect, useState } from 'react';
import {
  Activity,
  BrainCircuit,
  Cpu,
  Database,
  Network,
  RefreshCw,
  Server,
  Terminal,
  Wifi,
} from 'lucide-react';
import { api } from '../services/api';
import type { SafetyDecision, SystemHealthStatus, SystemLog } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { DeviceTopologyPage } from './DeviceTopologyPage';

export const SystemDiagnosticsPage: React.FC = () => {
  const [tab, setTab] = useState<'diagnostics' | 'architecture'>('diagnostics');
  const [diag, setDiag] = useState<SystemHealthStatus | null>(null);
  const [qnxStatus, setQnxStatus] = useState<any>(null);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [pingResult, setPingResult] = useState<any>(null);
  const [switching, setSwitching] = useState(false);

  const loadAll = async () => {
    try {
      const [dRes, qRes] = await Promise.all([api.getSystemDiagnostics(), api.getQnxStatus()]);
      setDiag(dRes);
      setQnxStatus(qRes);
      setLogs(dRes.logs || []);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleModeSwitch = async (mode: 'SIMULATION' | 'QNX_LIVE') => {
    setSwitching(true);
    setPingResult(null);
    try {
      await api.setQnxMode(mode);
      await loadAll();
    } finally {
      setSwitching(false);
    }
  };

  const handlePing = async () => {
    const res = await api.pingQnx();
    setPingResult(res);
    loadAll();
  };

  const isLive = qnxStatus?.mode === 'QNX_LIVE';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">System Diagnostics</h1>
          <p className="text-xs text-slate-400">
            Restricted administrator view for QNX 8.0 native safety engine, infrastructure health, and technical logs
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-[#222834] bg-[#141820] p-1">
            <button
              onClick={() => setTab('diagnostics')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'diagnostics' ? 'bg-[#FF6B1A] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" /> QNX &amp; Infrastructure
            </button>
            <button
              onClick={() => setTab('architecture')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === 'architecture' ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Network className="h-3.5 w-3.5" /> Architecture View
            </button>
          </div>
          {tab === 'diagnostics' && (
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#222834] bg-[#141820] px-3 py-2 text-xs font-medium text-slate-300 hover:border-[#FF6B1A]/50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </button>
          )}
        </div>
      </div>

      {tab === 'architecture' ? (
        <DeviceTopologyPage />
      ) : (
        <>
          {/* Infrastructure Connectivity */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { name: 'Express Backend', status: diag?.backend || 'OFFLINE', icon: Server },
              { name: 'MongoDB Database', status: diag?.database || 'DISCONNECTED', icon: Database },
              { name: 'Python ML Service', status: diag?.mlService || 'UNAVAILABLE', icon: BrainCircuit },
              {
                name: 'Sensor Simulator',
                status: diag?.simulator?.running
                  ? diag.simulator.paused
                    ? 'WARNING'
                    : 'ONLINE'
                  : 'OFFLINE',
                icon: Activity,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.name}
                  className="bg-industrial-card flex items-center justify-between rounded-2xl p-4"
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-4.5 w-4.5 text-cyan-400" />
                    <span className="text-xs font-semibold text-white">{item.name}</span>
                  </div>
                  <StatusBadge status={item.status} />
                </div>
              );
            })}
          </div>

          {/* QNX Mode Banner */}
          <div
            className={`rounded-2xl border p-5 ${
              isLive
                ? 'border-cyan-500/40 bg-cyan-500/10'
                : 'border-[#FF6B1A]/40 bg-[#FF6B1A]/10'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <Cpu className={`h-5 w-5 ${isLive ? 'text-cyan-400' : 'text-[#FF6B1A]'}`} />
                  <h2 className="text-base font-bold text-white">
                    {isLive
                      ? 'QNX LIVE MODE (Native C/C++ TCP IPC)'
                      : 'SIMULATION MODE (Host-Side Rule Evaluator)'}
                  </h2>
                </div>
                <p className="mt-1 text-xs text-slate-300">
                  {isLive
                    ? `Communicating with native QNX 8.0 safety engine at ${qnxStatus?.host}:${qnxStatus?.port}.`
                    : 'Running deterministic Windows/host-side safety simulation. This is NOT native QNX 8.0 kernel execution.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handlePing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-1.5 text-xs font-medium text-cyan-400 hover:border-cyan-500/50"
                >
                  <Wifi className="h-3.5 w-3.5" /> Ping Native Engine
                </button>
                <div className="flex rounded-xl border border-[#222834] bg-[#0D1015] p-1">
                  <button
                    disabled={switching}
                    onClick={() => handleModeSwitch('SIMULATION')}
                    className={`rounded-lg px-3 py-1 font-mono text-xs font-semibold transition ${
                      !isLive ? 'bg-[#FF6B1A] text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    SIMULATION
                  </button>
                  <button
                    disabled={switching}
                    onClick={() => handleModeSwitch('QNX_LIVE')}
                    className={`rounded-lg px-3 py-1 font-mono text-xs font-semibold transition ${
                      isLive ? 'bg-cyan-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    QNX LIVE
                  </button>
                </div>
              </div>
            </div>

            {pingResult && (
              <div className="mt-3 rounded-xl border border-[#222834] bg-[#0D1015] p-3 font-mono text-xs text-slate-200">
                {pingResult.reachable
                  ? `Native QNX Engine reachable! RTT: ${pingResult.rttMs} ms · Version: ${
                      pingResult.response?.qnxVersion || 'Unknown'
                    }`
                  : pingResult.error || pingResult.message}
              </div>
            )}
          </div>

          {/* QNX Runtime Metrics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="bg-industrial-card rounded-2xl p-4">
              <div className="text-[11px] text-slate-400">Engine Connection</div>
              <div className="mt-2">
                <StatusBadge
                  status={
                    isLive
                      ? qnxStatus?.connected
                        ? 'CONNECTED'
                        : 'UNAVAILABLE'
                      : 'SIMULATION'
                  }
                  size="md"
                />
              </div>
            </div>
            <div className="bg-industrial-card rounded-2xl p-4">
              <div className="text-[11px] text-slate-400">QNX Version</div>
              <div className="mt-1.5 font-mono text-sm font-bold text-white">
                {qnxStatus?.version || 'Not Connected (Simulation)'}
              </div>
            </div>
            <div className="bg-industrial-card rounded-2xl p-4">
              <div className="text-[11px] text-slate-400">Events Processed</div>
              <div className="mt-1.5 font-mono text-xl font-bold text-cyan-400 tabular-nums">
                {qnxStatus?.eventsProcessed ?? 0}
              </div>
            </div>
            <div className="bg-industrial-card rounded-2xl p-4">
              <div className="text-[11px] text-slate-400">Avg Processing Latency</div>
              <div className="mt-1.5 font-mono text-xl font-bold text-white tabular-nums">
                {qnxStatus?.avgLatencyMs != null ? `${qnxStatus.avgLatencyMs} ms` : 'N/A (Sim)'}
              </div>
            </div>
            <div className="bg-industrial-card rounded-2xl p-4">
              <div className="text-[11px] text-slate-400">Last Communication</div>
              <div className="mt-1.5 font-mono text-xs text-slate-300">
                {qnxStatus?.lastCommunication
                  ? new Date(qnxStatus.lastCommunication).toLocaleString()
                  : 'Never'}
              </div>
            </div>
          </div>

          {/* Decisions & Technical/Audit Logs */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="bg-industrial-card rounded-2xl p-5">
              <h3 className="mb-3 text-sm font-semibold text-white">Recent Safety Decisions</h3>
              <div className="space-y-2">
                {(qnxStatus?.recentDecisions || []).map((d: SafetyDecision) => (
                  <div
                    key={d._id}
                    className="flex items-center justify-between rounded-xl border border-[#222834] bg-[#0D1015] p-3 text-xs"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="font-mono font-bold text-white">
                        {d.motorId} · {d.executionMode}
                      </div>
                      <div className="truncate text-slate-400">{d.reason}</div>
                    </div>
                    <StatusBadge status={d.decision} />
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-industrial-card rounded-2xl p-5">
              <div className="mb-3 flex items-center gap-2">
                <Terminal className="h-4 w-4 text-cyan-400" />
                <h3 className="text-sm font-semibold text-white">Technical &amp; Audit Logs</h3>
              </div>
              <div className="max-h-96 space-y-1.5 overflow-y-auto rounded-xl border border-[#222834] bg-[#090B0E] p-3 font-mono text-[11px]">
                {logs.length === 0 ? (
                  <div className="text-slate-500">No runtime logs recorded yet.</div>
                ) : (
                  logs.map((log) => (
                    <div key={log._id} className="flex items-start gap-2 border-b border-[#141820] pb-1">
                      <span className="shrink-0 text-slate-500">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </span>
                      <span className="shrink-0 text-cyan-400">[{log.component}]</span>
                      <span className="text-slate-300">{log.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
