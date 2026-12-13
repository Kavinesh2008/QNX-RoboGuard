import React, { useEffect, useState } from 'react';
import { BarChart3, Download, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { Motor } from '../types';

const PIE_COLORS = ['#FF6B1A', '#06B6D4', '#F59E0B', '#EF4444', '#10B981', '#8B5CF6'];

export const AnalyticsReportsPage: React.FC = () => {
  const [range, setRange] = useState('24h');
  const [motorId, setMotorId] = useState('ALL');
  const [motors, setMotors] = useState<Motor[]>([]);
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api
      .getMotors()
      .then((res) => setMotors(res.motors || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    api
      .getAnalyticsTrends(range, motorId)
      .then((res) => setData(res))
      .catch(() => {});
  }, [range, motorId]);

  const exportCsv = () => {
    if (!data?.trends?.length) return;
    const headers = ['timestamp', 'motorId', 'vibration', 'temperature', 'speed', 'current', 'healthScore'];
    const rows = data.trends.map((t: any) =>
      [t.timestamp, t.motorId, t.vibration, t.temperature, t.speed, t.current, t.healthScore].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `roboguard-telemetry-${motorId}-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const trendPoints = (data?.trends || []).map((t: any) => ({
    ...t,
    timeLabel: new Date(t.timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Analytics &amp; Reports</h1>
          <p className="text-xs text-slate-400">
            Historical sensor trends, fault distributions, fleet comparison, and exportable reports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={motorId}
            onChange={(e) => setMotorId(e.target.value)}
            className="rounded-xl border border-[#222834] bg-[#141820] px-3 py-2 text-xs text-slate-200"
          >
            <option value="ALL">All Motors</option>
            {motors.map((m) => (
              <option key={m.motorId} value={m.motorId}>
                {m.motorId}
              </option>
            ))}
          </select>

          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="rounded-xl border border-[#222834] bg-[#141820] px-3 py-2 text-xs text-slate-200"
          >
            <option value="1h">Last 1 Hour</option>
            <option value="24h">Last 24 Hours</option>
            <option value="7d">Last 7 Days</option>
          </select>

          <button
            onClick={exportCsv}
            disabled={!trendPoints.length}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF6B1A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#ff7f3a] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>

          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#222834] bg-[#141820] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/50"
          >
            <Printer className="h-3.5 w-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      {/* Trend Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="bg-industrial-card rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Motor Health &amp; Temperature Trends
          </h2>
          <div className="h-64">
            {trendPoints.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No historical telemetry available for this range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendPoints}>
                  <CartesianGrid stroke="#1E2430" strokeDasharray="3 3" />
                  <XAxis dataKey="timeLabel" stroke="#64748B" fontSize={10} />
                  <YAxis stroke="#64748B" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101319',
                      borderColor: '#222834',
                      fontSize: '11px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="healthScore" stroke="#10B981" dot={false} strokeWidth={2} />
                  <Line type="monotone" dataKey="temperature" stroke="#F59E0B" dot={false} strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-industrial-card rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">
            Vibration, Current &amp; Speed Trends
          </h2>
          <div className="h-64">
            {trendPoints.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No historical telemetry available for this range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendPoints}>
                  <CartesianGrid stroke="#1E2430" strokeDasharray="3 3" />
                  <XAxis dataKey="timeLabel" stroke="#64748B" fontSize={10} />
                  <YAxis yAxisId="left" stroke="#64748B" fontSize={10} />
                  <YAxis yAxisId="right" orientation="right" stroke="#06B6D4" fontSize={10} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101319',
                      borderColor: '#222834',
                      fontSize: '11px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line yAxisId="left" type="monotone" dataKey="vibration" stroke="#FF6B1A" dot={false} strokeWidth={2} />
                  <Line yAxisId="left" type="monotone" dataKey="current" stroke="#10B981" dot={false} strokeWidth={2} />
                  <Line yAxisId="right" type="monotone" dataKey="speed" stroke="#06B6D4" dot={false} strokeWidth={1.5} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Distributions & Fleet Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="bg-industrial-card rounded-2xl p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <BarChart3 className="h-4 w-4 text-[#FF6B1A]" /> Motor Health Comparison
          </h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.motorComparison || []}>
                <CartesianGrid stroke="#1E2430" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="motorId" stroke="#94A3B8" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#64748B" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101319',
                    borderColor: '#222834',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="healthScore" radius={[6, 6, 0, 0]} fill="#FF6B1A" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-industrial-card rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">Alerts by Severity</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.alertsBySeverity || []}>
                <CartesianGrid stroke="#1E2430" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="severity" stroke="#94A3B8" fontSize={11} />
                <YAxis allowDecimals={false} stroke="#64748B" fontSize={10} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101319',
                    borderColor: '#222834',
                    fontSize: '11px',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} fill="#06B6D4" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-industrial-card rounded-2xl p-5">
          <h2 className="mb-3 text-sm font-semibold text-white">AI Fault Distribution</h2>
          <div className="h-56">
            {data?.faultDistribution?.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.faultDistribution}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {data.faultDistribution.map((_: any, i: number) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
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
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                Run AI predictions to populate fault distribution.
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Recurring Fault Patterns */}
      <div className="bg-industrial-card overflow-hidden rounded-2xl">
        <div className="border-b border-[#222834] px-5 py-3.5 text-sm font-semibold text-white">
          Recurring Fault Patterns
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#222834] bg-[#0F1218] text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-3">Motor ID</th>
                <th className="px-4 py-3">Fault Category</th>
                <th className="px-4 py-3">Occurrences</th>
                <th className="px-4 py-3">Last Observed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222834]">
              {!data?.recurringFaults?.length ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                    No recurring fault patterns recorded in this window.
                  </td>
                </tr>
              ) : (
                data.recurringFaults.map((rf: any, idx: number) => (
                  <tr key={`${rf.motorId}-${idx}`} className="hover:bg-[#181D26]/50">
                    <td className="px-4 py-2.5 font-mono font-bold text-[#FF6B1A]">
                      {rf.motorId}
                    </td>
                    <td className="px-4 py-2.5 text-white">{rf.faultCategory}</td>
                    <td className="px-4 py-2.5 font-mono text-amber-400">{rf.occurrences}</td>
                    <td className="px-4 py-2.5 font-mono text-slate-400">
                      {new Date(rf.lastSeen).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
