import React, { useEffect, useState } from 'react';
import { Check, CheckCheck, Cpu, Search, ShieldAlert } from 'lucide-react';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import type { Alert, Motor, SafetyDecision } from '../types';
import { StatusBadge } from '../components/StatusBadge';

export const SafetyAlertsPage: React.FC = () => {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [decisions, setDecisions] = useState<SafetyDecision[]>([]);
  const [motors, setMotors] = useState<Motor[]>([]);
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [motorFilter, setMotorFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  // Safety evaluation form
  const [evalMotorId, setEvalMotorId] = useState('');
  const [evalInputs, setEvalInputs] = useState({
    vibration: 2.1,
    temperature: 54,
    speed: 1460,
    current: 13.5,
  });
  const [evalError, setEvalError] = useState<string | null>(null);
  const [evaluating, setEvaluating] = useState(false);

  const loadAll = async () => {
    try {
      const [aRes, dRes, mRes] = await Promise.all([
        api.getAlerts({
          severity: severityFilter,
          status: statusFilter,
          motorId: motorFilter,
          search,
        }),
        api.getSafetyDecisions(undefined, 30),
        api.getMotors(),
      ]);
      setAlerts(aRes.alerts || []);
      setDecisions(dRes.decisions || []);
      const mList: Motor[] = mRes.motors || [];
      setMotors(mList);
      if (!evalMotorId && mList.length > 0) setEvalMotorId(mList[0].motorId);
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    loadAll();
  }, [severityFilter, statusFilter, motorFilter]);

  useEffect(() => {
    const socket = getSocket();
    const onNewAlert = (a: Alert) => setAlerts((prev) => [a, ...prev]);
    const onDecision = (d: SafetyDecision) => setDecisions((prev) => [d, ...prev.slice(0, 29)]);
    socket.on('alert:new', onNewAlert);
    socket.on('safety:decision', onDecision);
    return () => {
      socket.off('alert:new', onNewAlert);
      socket.off('safety:decision', onDecision);
    };
  }, []);

  const handleAck = async (id: string) => {
    const res = await api.acknowledgeAlert(id);
    setAlerts((prev) => prev.map((a) => (a._id === id ? res.alert : a)));
  };

  const handleResolve = async (id: string) => {
    const res = await api.resolveAlert(id);
    setAlerts((prev) => prev.map((a) => (a._id === id ? res.alert : a)));
  };

  const handleEvaluateSafety = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evalMotorId) return;
    setEvaluating(true);
    setEvalError(null);
    try {
      const res = await api.evaluateSafety({
        motorId: evalMotorId,
        vibration: Number(evalInputs.vibration),
        temperature: Number(evalInputs.temperature),
        speed: Number(evalInputs.speed),
        current: Number(evalInputs.current),
      });
      setDecisions((prev) => [res.decision, ...prev.slice(0, 29)]);
    } catch (err: any) {
      setEvalError(err?.message || 'Safety evaluation failed.');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Alerts &amp; Safety</h1>
        <p className="text-xs text-slate-400">
          Incident lifecycle triage, threshold violation tracking, and deterministic safety decision evaluation
        </p>
      </div>

      {/* Safety Decision Engine Interface */}
      <div className="bg-industrial-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222834] pb-3">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-cyan-400" />
            <h2 className="text-sm font-semibold text-white">Safety Decision Engine</h2>
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            Decisions: CONTINUE · WARNING · REDUCE_LOAD · EMERGENCY_STOP
          </span>
        </div>
        <p className="mt-2.5 text-[11px] text-slate-400">
          Deterministic safety rules evaluate sensor bounds independently of AI predictions. Decisions marked{' '}
          <span className="font-mono text-[#FF6B1A]">SIMULATION</span> are host-side evaluations and do not physically actuate hardware.
        </p>

        {evalError && (
          <div className="mt-3 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
            {evalError}
          </div>
        )}

        <form onSubmit={handleEvaluateSafety} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-6">
          <div>
            <label className="block text-[11px] text-slate-400">Motor</label>
            <select
              value={evalMotorId}
              onChange={(e) => setEvalMotorId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#222834] bg-[#0D1015] px-2.5 py-2 text-xs text-white"
            >
              {motors.map((m) => (
                <option key={m.motorId} value={m.motorId}>
                  {m.motorId}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Vibration (mm/s)</label>
            <input
              type="number"
              step="0.1"
              value={evalInputs.vibration}
              onChange={(e) => setEvalInputs({ ...evalInputs, vibration: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#222834] bg-[#0D1015] px-2.5 py-2 font-mono text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Temp (°C)</label>
            <input
              type="number"
              step="0.5"
              value={evalInputs.temperature}
              onChange={(e) => setEvalInputs({ ...evalInputs, temperature: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#222834] bg-[#0D1015] px-2.5 py-2 font-mono text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Speed (RPM)</label>
            <input
              type="number"
              step="10"
              value={evalInputs.speed}
              onChange={(e) => setEvalInputs({ ...evalInputs, speed: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#222834] bg-[#0D1015] px-2.5 py-2 font-mono text-xs text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] text-slate-400">Current (A)</label>
            <input
              type="number"
              step="0.5"
              value={evalInputs.current}
              onChange={(e) => setEvalInputs({ ...evalInputs, current: Number(e.target.value) })}
              className="mt-1 w-full rounded-xl border border-[#222834] bg-[#0D1015] px-2.5 py-2 font-mono text-xs text-white"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={evaluating || !evalMotorId}
              className="w-full rounded-xl bg-[#FF6B1A] py-2 text-xs font-semibold text-white hover:bg-[#ff7f3a] disabled:opacity-50"
            >
              {evaluating ? 'Evaluating...' : 'Evaluate Safety'}
            </button>
          </div>
        </form>
      </div>

      {/* Main Split: Alerts Table + Safety Decision History */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Alerts */}
        <div className="bg-industrial-card rounded-2xl p-5 xl:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#FF6B1A]" />
              <h2 className="text-sm font-semibold text-white">Alert Queue</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute top-2 left-2.5 h-3.5 w-3.5 text-slate-500" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadAll()}
                  placeholder="Search alerts..."
                  className="rounded-lg border border-[#222834] bg-[#0D1015] py-1.5 pr-2.5 pl-8 text-xs text-white"
                />
              </div>
              <select
                value={motorFilter}
                onChange={(e) => setMotorFilter(e.target.value)}
                className="rounded-lg border border-[#222834] bg-[#0D1015] px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="ALL">All Motors</option>
                {motors.map((m) => (
                  <option key={m.motorId} value={m.motorId}>
                    {m.motorId}
                  </option>
                ))}
              </select>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="rounded-lg border border-[#222834] bg-[#0D1015] px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="ALL">All Severity</option>
                <option value="CRITICAL">Critical</option>
                <option value="WARNING">Warning</option>
                <option value="INFO">Info</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-[#222834] bg-[#0D1015] px-2.5 py-1.5 text-xs text-slate-200"
              >
                <option value="ALL">All Status</option>
                <option value="OPEN">Open</option>
                <option value="ACKNOWLEDGED">Acknowledged</option>
                <option value="RESOLVED">Resolved</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            {alerts.length === 0 ? (
              <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-6 text-center text-xs text-slate-400">
                No alerts match the selected filters.
              </div>
            ) : (
              alerts.map((a) => (
                <div
                  key={a._id}
                  className="rounded-xl border border-[#222834] bg-[#0D1015] p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#FF6B1A]">
                          {a.motorId}
                        </span>
                        {a.motorName && (
                          <span className="text-xs text-slate-400">({a.motorName})</span>
                        )}
                        <span className="text-xs font-semibold text-white">{a.title}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">{a.description}</p>
                      {(a.triggeredParameter || a.observedValue || a.thresholdValue) && (
                        <div className="mt-1.5 flex flex-wrap gap-3 font-mono text-[11px] text-slate-300">
                          {a.triggeredParameter && <span>Param: {a.triggeredParameter}</span>}
                          {a.observedValue && <span>Observed: {a.observedValue}</span>}
                          {a.thresholdValue && <span>Threshold: {a.thresholdValue}</span>}
                        </div>
                      )}
                      <p className="mt-1 text-[11px] text-cyan-400/90">
                        Action: {a.recommendedAction}
                      </p>
                      {(a.acknowledgedAt || a.resolvedAt) && (
                        <div className="mt-1 font-mono text-[10px] text-slate-500">
                          {a.acknowledgedAt &&
                            `Ack: ${new Date(a.acknowledgedAt).toLocaleTimeString()}${
                              a.acknowledgedBy ? ` by ${a.acknowledgedBy}` : ''
                            }`}
                          {a.acknowledgedAt && a.resolvedAt && ' · '}
                          {a.resolvedAt &&
                            `Resolved: ${new Date(a.resolvedAt).toLocaleTimeString()}${
                              a.resolvedBy ? ` by ${a.resolvedBy}` : ''
                            }`}
                        </div>
                      )}
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusBadge status={a.severity} />
                      <StatusBadge status={a.status} />
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#222834] pt-2 text-[11px] text-slate-500">
                    <span className="font-mono">{new Date(a.createdAt).toLocaleString()}</span>
                    <div className="flex items-center gap-2">
                      {a.status === 'OPEN' && (
                        <button
                          onClick={() => handleAck(a._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
                        >
                          <Check className="h-3 w-3" /> Acknowledge
                        </button>
                      )}
                      {a.status !== 'RESOLVED' && (
                        <button
                          onClick={() => handleResolve(a._id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                        >
                          <CheckCheck className="h-3 w-3" /> Resolve
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Safety Decision History */}
        <div className="bg-industrial-card rounded-2xl p-5 xl:col-span-5">
          <h2 className="mb-4 text-sm font-semibold text-white">Safety Decision Log</h2>
          <div className="space-y-2.5">
            {decisions.length === 0 ? (
              <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-6 text-center text-xs text-slate-400">
                No safety decisions recorded yet.
              </div>
            ) : (
              decisions.map((d) => (
                <div
                  key={d._id}
                  className="rounded-xl border border-[#222834] bg-[#0D1015] p-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-white">
                      {d.motorId} ·{' '}
                      <span
                        className={
                          d.executionMode === 'QNX_LIVE' ? 'text-cyan-400' : 'text-[#FF6B1A]'
                        }
                      >
                        {d.executionMode}
                      </span>
                    </span>
                    <StatusBadge status={d.decision} />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{d.reason}</p>
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-500">
                    <span>{new Date(d.timestamp).toLocaleString()}</span>
                    <span>{d.latencyMs != null ? `${d.latencyMs} ms` : 'Simulated'}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
