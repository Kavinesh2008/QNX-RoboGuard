import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  History,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { getSocket } from '../services/socket';
import type { Motor, Prediction, SafetyDecision, SensorReading } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import { HealthArcGauge } from '../components/HealthArcGauge';
import { ConfirmDialog } from '../components/ConfirmDialog';

const SCENARIO_OPTIONS = [
  { value: 'NORMAL', label: 'Normal Operation' },
  { value: 'GRADUAL_OVERHEAT', label: 'Gradual Temperature Rise' },
  { value: 'ABNORMAL_VIBRATION', label: 'Abnormal Vibration' },
  { value: 'HIGH_CURRENT', label: 'High Phase Current' },
  { value: 'SPEED_VARIATION', label: 'Unexpected Speed Swing' },
  { value: 'CRITICAL_FAULT', label: 'Critical Fault Scenario' },
];

function toLocalDateTimeInput(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export const LiveMonitoringPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();

  const [motors, setMotors] = useState<Motor[]>([]);
  const [selectedId, setSelectedId] = useState<string>(searchParams.get('motor') || '');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('ALL');
  const [range, setRange] = useState('all');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [history, setHistory] = useState<SensorReading[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [decisions, setDecisions] = useState<SafetyDecision[]>([]);
  const [simStatus, setSimStatus] = useState<any>(null);
  const [replaying, setReplaying] = useState(false);
  const replayTimerRef = useRef<number | null>(null);

  // Manual Sensor Reading Modal
  const [manualOpen, setManualOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    motorId: '',
    vibration: '',
    temperature: '',
    speed: '',
    current: '',
    timestamp: toLocalDateTimeInput(),
  });
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualSubmitting, setManualSubmitting] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [clearDemoOpen, setClearDemoOpen] = useState(false);
  const [clearingDemo, setClearingDemo] = useState(false);

  const loadMotorsAndSim = async () => {
    try {
      const [mRes, sRes] = await Promise.all([api.getMotors(), api.getSimulatorStatus()]);
      const list: Motor[] = mRes.motors || [];
      setMotors(list);
      setSimStatus(sRes);
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0].motorId);
      }
    } catch {
      // handled gracefully
    }
  };

  useEffect(() => {
    loadMotorsAndSim();
    return () => {
      if (replayTimerRef.current) window.clearInterval(replayTimerRef.current);
    };
  }, []);

  const loadMotorDetails = async (motorId: string) => {
    if (!motorId || replaying) return;
    try {
      const [hRes, pRes, dRes] = await Promise.all([
        api.getMotorSensorHistory(motorId, {
          range,
          source: sourceFilter,
          startDate: startDate ? new Date(startDate).toISOString() : undefined,
          endDate: endDate ? new Date(endDate).toISOString() : undefined,
          limit: 120,
        }),
        api.getPredictions(motorId, 5),
        api.getSafetyDecisions(motorId, 5),
      ]);
      setHistory(hRes.readings || []);
      setPredictions(pRes.predictions || []);
      setDecisions(dRes.decisions || []);
    } catch {
      // ignore transient
    }
  };

  useEffect(() => {
    if (selectedId) {
      setSearchParams({ motor: selectedId }, { replace: true });
      loadMotorDetails(selectedId);
    }
  }, [selectedId, range, sourceFilter, startDate, endDate]);

  useEffect(() => {
    const socket = getSocket();
    const onSensorUpdate = (payload: {
      reading: SensorReading;
      motorStatus: any;
      healthScore: number;
    }) => {
      const r = payload.reading;
      setMotors((prev) =>
        prev.map((m) =>
          m.motorId === r.motorId
            ? { ...m, status: payload.motorStatus, healthScore: payload.healthScore, latestReading: r }
            : m
        )
      );
      if (!replaying && r.motorId === selectedId) {
        if (sourceFilter === 'ALL' || sourceFilter === r.dataSource) {
          setHistory((prev) => [...prev.slice(-119), r]);
        }
      }
    };
    socket.on('sensor:update', onSensorUpdate);
    return () => {
      socket.off('sensor:update', onSensorUpdate);
    };
  }, [selectedId, replaying, sourceFilter]);

  const locations = useMemo(
    () => Array.from(new Set(motors.map((m) => m.location))).sort(),
    [motors]
  );

  const filteredMotors = useMemo(() => {
    return motors.filter((m) => {
      const matchStatus = statusFilter === 'ALL' || m.status === statusFilter;
      const matchLoc = locationFilter === 'ALL' || m.location === locationFilter;
      const q = search.trim().toLowerCase();
      const matchSearch =
        !q ||
        m.motorId.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q);
      return matchStatus && matchLoc && matchSearch;
    });
  }, [motors, search, statusFilter, locationFilter]);

  const selectedMotor = useMemo(
    () => motors.find((m) => m.motorId === selectedId) || motors[0] || null,
    [motors, selectedId]
  );

  const openManualModal = () => {
    setManualForm({
      motorId: selectedMotor?.motorId || motors[0]?.motorId || '',
      vibration: '',
      temperature: '',
      speed: '',
      current: '',
      timestamp: toLocalDateTimeInput(),
    });
    setManualError(null);
    setManualOpen(true);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manualSubmitting) return;
    setManualError(null);

    const vib = Number(manualForm.vibration);
    const temp = Number(manualForm.temperature);
    const spd = Number(manualForm.speed);
    const curr = Number(manualForm.current);

    if (!manualForm.motorId) {
      setManualError('Please select a motor.');
      return;
    }
    if (
      manualForm.vibration.trim() === '' ||
      manualForm.temperature.trim() === '' ||
      manualForm.speed.trim() === '' ||
      manualForm.current.trim() === ''
    ) {
      setManualError('All four sensor parameters are required.');
      return;
    }
    if ([vib, temp, spd, curr].some((v) => !Number.isFinite(v))) {
      setManualError('All sensor inputs must be valid numbers.');
      return;
    }
    if (vib < 0 || vib > 100) {
      setManualError('Vibration must be between 0 and 100 mm/s.');
      return;
    }
    if (temp < -40 || temp > 250) {
      setManualError('Temperature must be between -40 and 250 °C.');
      return;
    }
    if (spd < 0 || spd > 10000) {
      setManualError('Rotor speed must be between 0 and 10,000 RPM.');
      return;
    }
    if (curr < 0 || curr > 500) {
      setManualError('Current must be between 0 and 500 A.');
      return;
    }

    const parsedTime = new Date(manualForm.timestamp);
    if (Number.isNaN(parsedTime.getTime())) {
      setManualError('Please provide a valid reading timestamp.');
      return;
    }

    setManualSubmitting(true);
    try {
      const res = await api.ingestSensorReading({
        motorId: manualForm.motorId,
        vibration: vib,
        temperature: temp,
        speed: spd,
        current: curr,
        dataSource: 'MANUAL',
        timestamp: parsedTime.toISOString(),
      });

      setManualOpen(false);
      setSelectedId(manualForm.motorId);
      setBannerMsg({
        type: 'ok',
        text: `Saved MANUAL reading for ${manualForm.motorId} — Health: ${res.healthScore}% (${res.motorStatus})${
          res.safetyDecision ? ` · Safety: ${res.safetyDecision.decision}` : ''
        }`,
      });
      await loadMotorsAndSim();
      await loadMotorDetails(manualForm.motorId);
    } catch (err: any) {
      setManualError(err?.message || 'Failed to save sensor reading.');
    } finally {
      setManualSubmitting(false);
    }
  };

  const handleSimAction = async (action: 'start' | 'pause' | 'resume' | 'stop') => {
    try {
      const res = await api.controlSimulator(action);
      setSimStatus(res);
    } catch (err: any) {
      setBannerMsg({ type: 'err', text: err?.message || 'Simulator action failed.' });
    }
  };

  const handleScenarioChange = async (scenario: string) => {
    if (!selectedMotor) return;
    try {
      const res = await api.setSimulatorScenario(selectedMotor.motorId, scenario);
      setSimStatus(res);
    } catch (err: any) {
      setBannerMsg({ type: 'err', text: err?.message || 'Unable to set scenario.' });
    }
  };

  const handleClearDemo = async () => {
    setClearingDemo(true);
    try {
      const res = await api.clearDemoData();
      setClearDemoOpen(false);
      setBannerMsg({
        type: 'ok',
        text: `Cleared ${res.deletedCount} simulated readings. Manual & device readings preserved.`,
      });
      await loadMotorsAndSim();
      if (selectedId) await loadMotorDetails(selectedId);
    } catch (err: any) {
      setBannerMsg({ type: 'err', text: err?.message || 'Failed to clear demo data.' });
    } finally {
      setClearingDemo(false);
    }
  };

  const startReplay = async () => {
    if (!selectedMotor) return;
    if (replayTimerRef.current) window.clearInterval(replayTimerRef.current);
    const res = await api.replayMotorSensors(selectedMotor.motorId, 30);
    const full = res.readings || [];
    if (full.length === 0) return;

    setReplaying(true);
    setHistory([]);
    let idx = 0;
    replayTimerRef.current = window.setInterval(() => {
      idx += 1;
      setHistory(full.slice(0, idx));
      if (idx >= full.length) {
        if (replayTimerRef.current) window.clearInterval(replayTimerRef.current);
        setReplaying(false);
      }
    }, 350);
  };

  const stopReplay = () => {
    if (replayTimerRef.current) window.clearInterval(replayTimerRef.current);
    setReplaying(false);
    if (selectedMotor) loadMotorDetails(selectedMotor.motorId);
  };

  const chartData = useMemo(
    () =>
      history.map((r) => ({
        time: new Date(r.timestamp).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        vibration: Number(r.vibration.toFixed(2)),
        temperature: Number(r.temperature.toFixed(1)),
        speed: Math.round(r.speed),
        current: Number(r.current.toFixed(2)),
      })),
    [history]
  );

  return (
    <div className="space-y-6">
      {/* Header + Manual Entry + Optional Simulator Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Fleet Monitoring</h1>
          <p className="text-xs text-slate-400">
            Manual sensor data entry, historical telemetry inspection, and optional fault simulation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={openManualModal}
            className="glow-orange-sm inline-flex items-center gap-2 rounded-xl bg-[#FF6B1A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff7f3a]"
          >
            <Plus className="h-4 w-4" /> Add Sensor Reading
          </button>

          <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#222834] bg-[#141820] p-1.5">
            <span className="px-2 font-mono text-[11px] text-slate-400">
              SIM:{' '}
              <strong
                className={
                  simStatus?.running && !simStatus?.paused
                    ? 'text-emerald-400'
                    : simStatus?.paused
                    ? 'text-amber-400'
                    : 'text-slate-400'
                }
              >
                {simStatus?.running ? (simStatus.paused ? 'PAUSED' : 'RUNNING') : 'STOPPED'}
              </strong>
            </span>
            <button
              onClick={() => handleSimAction('start')}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-600/30"
            >
              <Play className="h-3 w-3" /> Start
            </button>
            <button
              onClick={() => handleSimAction(simStatus?.paused ? 'resume' : 'pause')}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600/20 px-2 py-1 text-xs font-medium text-amber-300 hover:bg-amber-600/30"
            >
              <Pause className="h-3 w-3" /> {simStatus?.paused ? 'Resume' : 'Pause'}
            </button>
            <button
              onClick={() => handleSimAction('stop')}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600/20 px-2 py-1 text-xs font-medium text-red-300 hover:bg-red-600/30"
            >
              <Square className="h-3 w-3" /> Stop
            </button>
            {isAdmin && (
              <button
                onClick={() => setClearDemoOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-2 py-1 text-xs font-medium text-red-300 hover:bg-red-500/20"
                title="Clear simulated readings"
              >
                <Trash2 className="h-3 w-3" /> Clear Demo
              </button>
            )}
          </div>
        </div>
      </div>

      {bannerMsg && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-xs ${
            bannerMsg.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {bannerMsg.type === 'ok' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{bannerMsg.text}</span>
          </div>
          <button onClick={() => setBannerMsg(null)} className="text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Filter Bar + Motor Cards */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[240px] flex-1">
          <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Motor ID, name, or location..."
            className="w-full rounded-xl border border-[#222834] bg-[#141820] py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 focus:border-[#FF6B1A] focus:outline-none"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#222834] bg-[#141820] px-3 py-2 text-sm text-slate-200 focus:border-[#FF6B1A] focus:outline-none"
        >
          <option value="ALL">All Conditions</option>
          <option value="HEALTHY">Healthy</option>
          <option value="WARNING">Warning</option>
          <option value="CRITICAL">Critical</option>
          <option value="OFFLINE">Offline</option>
        </select>
        <select
          value={locationFilter}
          onChange={(e) => setLocationFilter(e.target.value)}
          className="rounded-xl border border-[#222834] bg-[#141820] px-3 py-2 text-sm text-slate-200 focus:border-[#FF6B1A] focus:outline-none"
        >
          <option value="ALL">All Locations</option>
          {locations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        {filteredMotors.map((m) => {
          const active = selectedMotor?.motorId === m.motorId;
          const r = m.latestReading;
          return (
            <button
              key={m.motorId}
              onClick={() => setSelectedId(m.motorId)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-[#FF6B1A] bg-[#181D26] shadow-[0_0_24px_rgba(255,107,26,0.14)]'
                  : 'border-[#222834] bg-[#141820] hover:border-[#343E52]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-[#FF6B1A]">{m.motorId}</span>
                <StatusBadge status={r ? m.status : 'OFFLINE'} />
              </div>
              <div className="mt-2 truncate text-sm font-semibold text-white">{m.name}</div>
              <div className="truncate text-[11px] text-slate-400">
                {m.type} · {m.location}
              </div>

              {!r ? (
                <div className="mt-3 rounded-lg border border-dashed border-[#2A3140] bg-[#0D1015] px-2.5 py-3 text-center text-[11px] text-slate-400">
                  No sensor data available
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-[11px] text-slate-300 tabular-nums">
                  <div>Vib: {r.vibration.toFixed(2)}</div>
                  <div>Temp: {r.temperature.toFixed(1)}°C</div>
                  <div>RPM: {Math.round(r.speed)}</div>
                  <div>Curr: {r.current.toFixed(1)}A</div>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between border-t border-[#222834] pt-2 text-[11px]">
                <span className="text-slate-400">
                  Health: {r && m.healthScore != null ? `${m.healthScore}%` : '--'}
                </span>
                <span className="font-mono text-slate-500">
                  {r ? `${r.dataSource} · ${new Date(r.timestamp).toLocaleTimeString()}` : 'No readings'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Motor Detailed View */}
      {selectedMotor && (
        <div className="space-y-6">
          <div className="bg-industrial-card rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#2A3140] bg-[#1A1F29]">
                  <Activity className="h-6 w-6 text-[#FF6B1A]" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-xl font-bold text-white">
                      {selectedMotor.motorId} — {selectedMotor.name}
                    </h2>
                    <StatusBadge
                      status={selectedMotor.latestReading ? selectedMotor.status : 'OFFLINE'}
                      pulse={!!selectedMotor.latestReading}
                    />
                  </div>
                  <p className="text-xs text-slate-400">
                    {selectedMotor.type} · {selectedMotor.location} · Latest Source:{' '}
                    <span className="font-mono text-cyan-400">
                      {replaying
                        ? 'HISTORICAL_REPLAY'
                        : selectedMotor.latestReading?.dataSource || 'NONE'}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={simStatus?.activeScenarios?.[selectedMotor.motorId] || 'NORMAL'}
                  onChange={(e) => handleScenarioChange(e.target.value)}
                  className="rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-1.5 text-xs text-slate-200 focus:border-[#FF6B1A] focus:outline-none"
                >
                  {SCENARIO_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Sim Scenario: {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                  className="rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-1.5 text-xs text-slate-200"
                >
                  <option value="ALL">All Sources</option>
                  <option value="MANUAL">Manual Only</option>
                  <option value="SIMULATOR">Simulator Only</option>
                  <option value="DEVICE">Device Only</option>
                </select>

                <div className="flex rounded-xl border border-[#222834] bg-[#0D1015] p-0.5">
                  {['15m', '1h', '6h', '24h', 'all'].map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        setStartDate('');
                        setEndDate('');
                        setRange(r);
                      }}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs uppercase transition ${
                        range === r && !startDate && !endDate
                          ? 'bg-[#FF6B1A] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                {replaying ? (
                  <button
                    onClick={stopReplay}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Stop Replay
                  </button>
                ) : (
                  <button
                    onClick={startReplay}
                    disabled={history.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#222834] bg-[#1A1F29] px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-500/50 hover:text-white disabled:opacity-40"
                  >
                    <History className="h-3.5 w-3.5 text-cyan-400" /> Replay
                  </button>
                )}
              </div>
            </div>

            {/* Health Gauge & Charts */}
            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="flex flex-col items-center justify-center rounded-xl border border-[#222834] bg-[#0D1015] p-4 lg:col-span-3">
                {selectedMotor.latestReading && selectedMotor.healthScore != null ? (
                  <HealthArcGauge
                    score={selectedMotor.healthScore}
                    label="UNIT HEALTH"
                    sublabel={selectedMotor.motorId}
                  />
                ) : (
                  <div className="py-8 text-center">
                    <div className="font-mono text-lg font-bold text-slate-500">--%</div>
                    <div className="mt-1 text-xs text-slate-400">No sensor data available</div>
                  </div>
                )}
                <div className="mt-4 w-full space-y-1.5 border-t border-[#222834] pt-3 font-mono text-[11px] text-slate-400">
                  <div className="flex justify-between">
                    <span>Vib Limit:</span>
                    <span className="text-white">
                      {selectedMotor.thresholds?.vibrationMax ?? 4.5} mm/s
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Temp Limit:</span>
                    <span className="text-white">
                      {selectedMotor.thresholds?.temperatureMax ?? 75} °C
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Speed Range:</span>
                    <span className="text-white">
                      {selectedMotor.thresholds?.speedMin ?? 900}–
                      {selectedMotor.thresholds?.speedMax ?? 1850} RPM
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Current Max:</span>
                    <span className="text-white">
                      {selectedMotor.thresholds?.currentMax ?? 20} A
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-9">
                <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-4">
                  <div className="mb-2 text-xs font-semibold text-slate-300">
                    Vibration (mm/s) &amp; Temperature (°C)
                  </div>
                  <div className="h-52">
                    {chartData.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        No sensor data available
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid stroke="#1E2430" strokeDasharray="3 3" />
                          <XAxis dataKey="time" stroke="#64748B" fontSize={10} />
                          <YAxis stroke="#64748B" fontSize={10} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#101319',
                              borderColor: '#222834',
                              fontSize: '11px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <ReferenceLine
                            y={selectedMotor.thresholds?.temperatureMax ?? 75}
                            stroke="#EF4444"
                            strokeDasharray="3 3"
                          />
                          <Line
                            type="monotone"
                            dataKey="vibration"
                            stroke="#FF6B1A"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="temperature"
                            stroke="#F59E0B"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-4">
                  <div className="mb-2 text-xs font-semibold text-slate-300">
                    Speed (RPM) &amp; Current (A)
                  </div>
                  <div className="h-52">
                    {chartData.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-xs text-slate-400">
                        No sensor data available
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid stroke="#1E2430" strokeDasharray="3 3" />
                          <XAxis dataKey="time" stroke="#64748B" fontSize={10} />
                          <YAxis yAxisId="left" stroke="#06B6D4" fontSize={10} />
                          <YAxis yAxisId="right" orientation="right" stroke="#10B981" fontSize={10} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#101319',
                              borderColor: '#222834',
                              fontSize: '11px',
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: '11px' }} />
                          <Line
                            yAxisId="left"
                            type="monotone"
                            dataKey="speed"
                            stroke="#06B6D4"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="current"
                            stroke="#10B981"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Sensor Reading History Table with Date Filter */}
          <div className="bg-industrial-card overflow-hidden rounded-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222834] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-white">
                Sensor Reading History ({selectedMotor.motorId})
              </h3>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <label className="text-slate-400">From:</label>
                <input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="rounded-lg border border-[#222834] bg-[#0D1015] px-2 py-1 font-mono text-xs text-white"
                />
                <label className="text-slate-400">To:</label>
                <input
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="rounded-lg border border-[#222834] bg-[#0D1015] px-2 py-1 font-mono text-xs text-white"
                />
                {(startDate || endDate) && (
                  <button
                    onClick={() => {
                      setStartDate('');
                      setEndDate('');
                    }}
                    className="rounded-lg border border-[#222834] px-2 py-1 text-slate-300 hover:text-white"
                  >
                    Clear Dates
                  </button>
                )}
              </div>
            </div>
            <div className="max-h-72 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-[#222834] bg-[#0F1218] text-slate-400 uppercase">
                  <tr>
                    <th className="px-4 py-2.5">Timestamp</th>
                    <th className="px-4 py-2.5">Source</th>
                    <th className="px-4 py-2.5">Vibration</th>
                    <th className="px-4 py-2.5">Temperature</th>
                    <th className="px-4 py-2.5">Speed</th>
                    <th className="px-4 py-2.5">Current</th>
                    <th className="px-4 py-2.5">Health</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222834]">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                        No sensor data available for {selectedMotor.motorId} matching these filters.
                      </td>
                    </tr>
                  ) : (
                    history
                      .slice()
                      .reverse()
                      .map((r, idx) => (
                        <tr key={r._id || idx} className="hover:bg-[#181D26]/50">
                          <td className="px-4 py-2 font-mono text-slate-300">
                            {new Date(r.timestamp).toLocaleString()}
                          </td>
                          <td className="px-4 py-2">
                            <span
                              className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                                r.dataSource === 'MANUAL'
                                  ? 'bg-cyan-500/20 text-cyan-300'
                                  : r.dataSource === 'DEVICE'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-[#FF6B1A]/20 text-[#FF8A47]'
                              }`}
                            >
                              {r.dataSource}
                            </span>
                          </td>
                          <td className="px-4 py-2 font-mono text-white tabular-nums">
                            {r.vibration.toFixed(2)} mm/s
                          </td>
                          <td className="px-4 py-2 font-mono text-white tabular-nums">
                            {r.temperature.toFixed(1)} °C
                          </td>
                          <td className="px-4 py-2 font-mono text-white tabular-nums">
                            {Math.round(r.speed)} RPM
                          </td>
                          <td className="px-4 py-2 font-mono text-white tabular-nums">
                            {r.current.toFixed(2)} A
                          </td>
                          <td className="px-4 py-2 font-mono text-slate-300">
                            {r.healthScore != null ? `${r.healthScore}%` : '--'}
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Predictions & Safety Decisions */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="bg-industrial-card rounded-2xl p-5">
              <h3 className="mb-3 text-sm font-semibold text-white">
                Recent AI Predictions ({selectedMotor.motorId})
              </h3>
              <div className="space-y-2">
                {predictions.length === 0 ? (
                  <p className="text-xs text-slate-400">No predictions logged for this unit yet.</p>
                ) : (
                  predictions.map((p) => (
                    <div
                      key={p._id}
                      className="flex items-center justify-between rounded-xl border border-[#222834] bg-[#0D1015] p-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">{p.faultCategory}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          Confidence: {(p.confidence * 100).toFixed(1)}% ·{' '}
                          {new Date(p.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                      <StatusBadge status={p.predictedCondition} />
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-industrial-card rounded-2xl p-5">
              <h3 className="mb-3 text-sm font-semibold text-white">
                Recent Safety Decisions ({selectedMotor.motorId})
              </h3>
              <div className="space-y-2">
                {decisions.length === 0 ? (
                  <p className="text-xs text-slate-400">
                    No safety decisions recorded for this unit yet.
                  </p>
                ) : (
                  decisions.map((d) => (
                    <div
                      key={d._id}
                      className="flex items-center justify-between rounded-xl border border-[#222834] bg-[#0D1015] p-3"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="truncate text-xs font-semibold text-white">{d.reason}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {d.executionMode} · {new Date(d.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                      <StatusBadge status={d.decision} />
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Manual Sensor Reading Modal */}
      {manualOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#222834] bg-[#141820] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white">Add Sensor Reading</h2>
                <p className="text-xs text-slate-400">
                  Recorded permanently as <span className="font-mono text-cyan-400">MANUAL</span>
                </p>
              </div>
              <button
                onClick={() => setManualOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {manualError && (
              <div className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-300">
                {manualError}
              </div>
            )}

            <form onSubmit={handleManualSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Select Motor *</label>
                <select
                  required
                  value={manualForm.motorId}
                  onChange={(e) => setManualForm({ ...manualForm, motorId: e.target.value })}
                  className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
                >
                  {motors.map((m) => (
                    <option key={m.motorId} value={m.motorId}>
                      {m.motorId} — {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Vibration (mm/s) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="e.g. 1.5"
                    value={manualForm.vibration}
                    onChange={(e) => setManualForm({ ...manualForm, vibration: e.target.value })}
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Temperature (°C) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="e.g. 45"
                    value={manualForm.temperature}
                    onChange={(e) => setManualForm({ ...manualForm, temperature: e.target.value })}
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Rotor Speed (RPM) *</label>
                  <input
                    type="number"
                    step="1"
                    required
                    placeholder="e.g. 1450"
                    value={manualForm.speed}
                    onChange={(e) => setManualForm({ ...manualForm, speed: e.target.value })}
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">Current (A) *</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    placeholder="e.g. 12"
                    value={manualForm.current}
                    onChange={(e) => setManualForm({ ...manualForm, current: e.target.value })}
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 font-mono text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">Reading Timestamp *</label>
                <input
                  type="datetime-local"
                  required
                  value={manualForm.timestamp}
                  onChange={(e) => setManualForm({ ...manualForm, timestamp: e.target.value })}
                  className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 font-mono text-sm text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setManualOpen(false)}
                  className="rounded-xl border border-[#222834] bg-[#1A1F29] px-4 py-2 text-xs font-medium text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={manualSubmitting}
                  className="rounded-xl bg-[#FF6B1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff7f3a] disabled:opacity-50"
                >
                  {manualSubmitting ? 'Saving...' : 'Submit Reading'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={clearDemoOpen}
        title="Clear Simulated Demo Data?"
        description="This will remove all readings tagged as SIMULATOR from MongoDB. Manual and physical device readings will be preserved."
        confirmLabel="Clear Simulated Data"
        loading={clearingDemo}
        onConfirm={handleClearDemo}
        onCancel={() => setClearDemoOpen(false)}
      />
    </div>
  );
};
