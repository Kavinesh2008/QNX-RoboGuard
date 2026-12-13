import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BrainCircuit,
  Check,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import type { DashboardSummary, SensorReading } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { HealthArcGauge } from '../components/HealthArcGauge';

export const CommandCenterPage: React.FC = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    try {
      setError(null);
      const dashRes = await api.getDashboardSummary();
      setSummary(dashRes);
    } catch (err: any) {
      setError(err?.message || 'Unable to load operational overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    const socket = getSocket();

    const handleSensorUpdate = (payload: {
      reading: SensorReading;
      motorStatus?: any;
      healthScore?: number;
      statusChanged?: boolean;
    }) => {
      const r = payload.reading;
      setSummary((prev) => {
        if (!prev) return prev;
        const updatedMotors = prev.motors.map((m) =>
          m.motorId === r.motorId
            ? {
                ...m,
                status: payload.motorStatus || m.status,
                healthScore: payload.healthScore ?? m.healthScore,
                latestReading: r,
              }
            : m
        );
        return { ...prev, motors: updatedMotors };
      });
      if (payload.statusChanged) {
        loadDashboard();
      }
    };

    const handleEventRefresh = () => {
      loadDashboard();
    };

    socket.on('sensor:update', handleSensorUpdate);
    socket.on('alert:new', handleEventRefresh);
    socket.on('safety:decision', handleEventRefresh);
    socket.on('prediction:new', handleEventRefresh);

    return () => {
      socket.off('sensor:update', handleSensorUpdate);
      socket.off('alert:new', handleEventRefresh);
      socket.off('safety:decision', handleEventRefresh);
      socket.off('prediction:new', handleEventRefresh);
    };
  }, []);

  const handleAcknowledge = async (alertId: string) => {
    try {
      await api.acknowledgeAlert(alertId);
      loadDashboard();
    } catch {
      // handled gracefully
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="flex items-center gap-3 font-mono text-sm text-slate-400">
          <RefreshCw className="h-4 w-4 animate-spin text-[#FF6B1A]" />
          Loading plant floor operations...
        </div>
      </div>
    );
  }

  if (error && !summary) {
    return (
      <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-6">
        <div className="flex items-center gap-3 text-red-300">
          <AlertTriangle className="h-5 w-5 text-red-400" />
          <h2 className="text-base font-semibold">Operational Data Unavailable</h2>
        </div>
        <p className="mt-2 text-sm text-slate-300">{error}</p>
        <button
          onClick={loadDashboard}
          className="mt-4 rounded-lg bg-[#FF6B1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff7f3a]"
        >
          Retry
        </button>
      </div>
    );
  }

  const totals = summary?.totals || {
    totalMotors: 0,
    healthyMotors: 0,
    warningMotors: 0,
    criticalMotors: 0,
    attentionMotors: 0,
    staleOrMissingMotors: 0,
    avgHealthScore: 0,
    activeAlerts: 0,
    predictedFaults: 0,
  };

  const healthDist = [
    { name: 'Healthy', value: totals.healthyMotors, color: '#10B981' },
    { name: 'Warning', value: totals.warningMotors, color: '#F59E0B' },
    { name: 'Critical', value: totals.criticalMotors, color: '#EF4444' },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      {/* Operational Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Operations Overview</h1>
          <p className="text-xs text-slate-400">
            Immediate machine health priorities, unresolved incidents, and predicted maintenance risks
          </p>
        </div>
        <button
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 rounded-xl border border-[#222834] bg-[#141820] px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:border-[#FF6B1A]/50 hover:text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* A. Operational Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        {[
          { label: 'Registered Motors', value: totals.totalMotors, color: 'text-white' },
          { label: 'Healthy Units', value: totals.healthyMotors, color: 'text-emerald-400' },
          { label: 'Requiring Attention', value: totals.attentionMotors, color: 'text-amber-400' },
          { label: 'Critical Units', value: totals.criticalMotors, color: 'text-red-400' },
          { label: 'Unresolved Alerts', value: totals.activeAlerts, color: 'text-[#FF6B1A]' },
          { label: 'Stale / Missing Data', value: totals.staleOrMissingMotors, color: 'text-slate-300' },
          { label: 'Predicted Faults', value: totals.predictedFaults, color: 'text-cyan-400' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-[#222834] bg-[#141820] px-4 py-3.5"
          >
            <div className="text-[11px] font-medium text-slate-400">{kpi.label}</div>
            <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${kpi.color}`}>
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* C. Priority Attention Panel + B. Fleet Health Overview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Priority Attention Panel */}
        <div className="bg-industrial-card rounded-2xl p-5 xl:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#FF6B1A]" />
              <h2 className="text-sm font-semibold text-white">Priority Attention Queue</h2>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              Ordered by severity
            </span>
          </div>

          {!summary?.priorityMotors?.length ? (
            <div className="flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-sm text-emerald-300">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
              All monitored motors are currently operating within nominal health thresholds.
            </div>
          ) : (
            <div className="space-y-3">
              {summary.priorityMotors.map((item) => (
                <div
                  key={item.motorId}
                  className={`rounded-xl border p-4 transition ${
                    item.status === 'CRITICAL'
                      ? 'border-red-500/40 bg-red-500/5'
                      : 'border-amber-500/35 bg-amber-500/5'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-sm font-bold text-[#FF6B1A]">
                          {item.motorId}
                        </span>
                        <span className="text-sm font-semibold text-white">{item.name}</span>
                        <StatusBadge status={item.status} pulse={item.status === 'CRITICAL'} />
                      </div>
                      <div className="mt-1 text-xs text-slate-400">
                        {item.location} · Health:{' '}
                        <strong className="font-mono text-white">{item.healthScore}%</strong>
                      </div>
                    </div>

                    <button
                      onClick={() => navigate(`/app/monitoring?motor=${item.motorId}`)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#FF6B1A] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#ff7f3a]"
                    >
                      Inspect Unit <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[#222834]/80 pt-3 text-xs sm:grid-cols-3">
                    <div>
                      <span className="text-slate-500">Abnormal Parameter:</span>
                      <div className="mt-0.5 font-mono font-semibold text-white">
                        {item.abnormalParameter} — {item.abnormalDetail}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">AI Assessment:</span>
                      <div className="mt-0.5 font-mono text-cyan-300">
                        {item.aiPrediction
                          ? `${item.aiPrediction.faultCategory} (${Math.round(
                              item.aiPrediction.confidence * 100
                            )}%)`
                          : 'No recent AI run'}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Recommended Action:</span>
                      <div className="mt-0.5 text-slate-200">{item.recommendedAction}</div>
                    </div>
                  </div>

                  <div className="mt-2 flex items-center gap-1.5 font-mono text-[10px] text-slate-500">
                    <Clock className="h-3 w-3" />
                    Latest reading: {new Date(item.timestamp).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fleet Health Overview */}
        <div className="bg-industrial-card flex flex-col justify-between rounded-2xl p-5 xl:col-span-4">
          <div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Fleet Health Distribution</h2>
            </div>
            <div className="mt-4 flex justify-center">
              <HealthArcGauge
                score={totals.avgHealthScore}
                label="FLEET HEALTH"
                sublabel={`${totals.totalMotors} units`}
                size={180}
              />
            </div>
          </div>

          <div className="mt-4 h-36">
            {healthDist.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={healthDist}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={36}
                    outerRadius={58}
                    paddingAngle={4}
                  >
                    {healthDist.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101319',
                      borderColor: '#222834',
                      fontSize: '11px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-slate-500">
                No motors registered.
              </div>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2 border-t border-[#222834] pt-3 text-center font-mono text-xs">
            <div>
              <div className="text-emerald-400 font-bold">{totals.healthyMotors}</div>
              <div className="text-[10px] text-slate-400">HEALTHY</div>
            </div>
            <div>
              <div className="text-amber-400 font-bold">{totals.warningMotors}</div>
              <div className="text-[10px] text-slate-400">WARNING</div>
            </div>
            <div>
              <div className="text-red-400 font-bold">{totals.criticalMotors}</div>
              <div className="text-[10px] text-slate-400">CRITICAL</div>
            </div>
          </div>
        </div>
      </div>

      {/* D. Recent Unresolved Alerts + F. Recent Operational Activity */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="bg-industrial-card rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-[#FF6B1A]" />
              <h2 className="text-sm font-semibold text-white">Unresolved Alerts</h2>
            </div>
            <button
              onClick={() => navigate('/app/safety')}
              className="text-xs font-medium text-[#FF6B1A] hover:underline"
            >
              Open Incident Queue
            </button>
          </div>

          <div className="space-y-2.5">
            {!summary?.recentAlerts?.length ? (
              <div className="rounded-xl border border-[#222834] bg-[#0F1218] p-4 text-xs text-slate-400">
                No unresolved alerts.
              </div>
            ) : (
              summary.recentAlerts.map((a) => (
                <div
                  key={a._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#222834] bg-[#0F1218] p-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#FF6B1A]">
                        {a.motorId}
                      </span>
                      <span className="truncate text-xs font-semibold text-white">{a.title}</span>
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-400">
                      {new Date(a.createdAt).toLocaleString()} · {a.status}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={a.severity} />
                    {a.status === 'OPEN' && (
                      <button
                        onClick={() => handleAcknowledge(a._id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/20"
                      >
                        <Check className="h-3 w-3" /> Ack
                      </button>
                    )}
                    <button
                      onClick={() => navigate('/app/safety')}
                      className="rounded-lg border border-[#222834] bg-[#1A1F29] px-2.5 py-1 text-[11px] text-slate-200 hover:border-[#FF6B1A]/50"
                    >
                      Open
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-industrial-card rounded-2xl p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BrainCircuit className="h-4 w-4 text-cyan-400" />
              <h2 className="text-sm font-semibold text-white">Recent Operational Activity</h2>
            </div>
          </div>

          <div className="space-y-2">
            {!summary?.recentActivity?.length ? (
              <div className="rounded-xl border border-[#222834] bg-[#0F1218] p-4 text-xs text-slate-400">
                No recent operational events recorded.
              </div>
            ) : (
              summary.recentActivity.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#222834] bg-[#0F1218] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium text-white">{ev.title}</div>
                    <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                      {ev.motorId} · {ev.kind} · {new Date(ev.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* E. Motor Fleet Overview Table */}
      <div className="bg-industrial-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-[#222834] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-white">Motor Fleet Overview</h2>
          <button
            onClick={() => navigate('/app/monitoring')}
            className="text-xs font-medium text-[#FF6B1A] hover:underline"
          >
            Open Fleet Monitoring
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#222834] bg-[#0F1218] text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-3">Motor ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Health</th>
                <th className="px-4 py-3">Vibration</th>
                <th className="px-4 py-3">Temp</th>
                <th className="px-4 py-3">Speed</th>
                <th className="px-4 py-3">Current</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222834]">
              {(summary?.motors || []).map((m) => {
                const r = m.latestReading;
                return (
                  <tr
                    key={m.motorId}
                    onClick={() => navigate(`/app/monitoring?motor=${m.motorId}`)}
                    className="cursor-pointer hover:bg-[#181D26]/60"
                  >
                    <td className="px-4 py-3 font-mono font-bold text-[#FF6B1A]">{m.motorId}</td>
                    <td className="px-4 py-3 font-medium text-white">{m.name}</td>
                    <td className="px-4 py-3 text-slate-400">{m.location}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={m.status} />
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-white">
                      {r && m.healthScore != null ? `${m.healthScore}%` : '--'}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                      {r ? `${r.vibration.toFixed(2)} mm/s` : '--'}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                      {r ? `${r.temperature.toFixed(1)} °C` : '--'}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                      {r ? `${Math.round(r.speed)} RPM` : '--'}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300 tabular-nums">
                      {r ? `${r.current.toFixed(2)} A` : '--'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
