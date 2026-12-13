import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BrainCircuit,
  CheckCircle2,
  Play,
  RefreshCw,
  Sliders,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { Motor, Prediction, SensorReading } from '../types';
import { StatusBadge } from '../components/StatusBadge';

const RECOMMENDED_ACTIONS: Record<string, string> = {
  'Nominal Operation': 'No corrective maintenance required. Continue routine scheduled monitoring.',
  'Early Bearing Wear': 'Inspect motor bearings, lubrication, and shaft coupling alignment at next planned stop.',
  'Thermal Overload': 'Check cooling fan operation, clear ventilation ducts, and verify ambient thermal load.',
  'Electrical Overcurrent': 'Inspect stator winding resistance, phase balance, and drive inverter current limits.',
  'Rotor / Speed Instability': 'Verify encoder feedback signal integrity and PID speed loop tuning.',
  'Critical Multi-Fault': 'Reduce load or initiate controlled stop immediately; perform full mechanical & electrical inspection.',
};

export const PredictionCenterPage: React.FC = () => {
  const [motors, setMotors] = useState<Motor[]>([]);
  const [selectedMotorId, setSelectedMotorId] = useState('');
  const [inputMode, setInputMode] = useState<'latest' | 'historical' | 'manual'>('latest');
  const [motorReadings, setMotorReadings] = useState<SensorReading[]>([]);
  const [selectedReadingId, setSelectedReadingId] = useState('');
  const [customValues, setCustomValues] = useState({
    vibration: 1.8,
    temperature: 50,
    speed: 1460,
    current: 13.0,
  });

  const [latestPrediction, setLatestPrediction] = useState<Prediction | null>(null);
  const [history, setHistory] = useState<Prediction[]>([]);
  const [modelInfo, setModelInfo] = useState<any>(null);
  const [mlError, setMlError] = useState<string | null>(null);
  const [predicting, setPredicting] = useState(false);

  const loadData = async () => {
    try {
      const [mRes, pRes] = await Promise.all([api.getMotors(), api.getPredictions(undefined, 25)]);
      const list: Motor[] = mRes.motors || [];
      setMotors(list);
      if (!selectedMotorId && list.length > 0) {
        setSelectedMotorId(list[0].motorId);
      }
      setHistory(pRes.predictions || []);
      if (pRes.predictions?.length > 0 && !latestPrediction) {
        setLatestPrediction(pRes.predictions[0]);
      }
    } catch {
      // handled gracefully
    }

    try {
      const info = await api.getModelEvaluation();
      setModelInfo(info);
      setMlError(null);
    } catch (err: any) {
      setMlError(err?.message || 'Python AI/ML service is currently unavailable.');
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!selectedMotorId) return;
    api
      .getMotorSensorHistory(selectedMotorId, { range: 'all', limit: 30 })
      .then((res) => {
        const list = (res.readings || []).slice().reverse();
        setMotorReadings(list);
        setSelectedReadingId(list[0]?._id || '');
      })
      .catch(() => setMotorReadings([]));
  }, [selectedMotorId]);

  const handleRunPrediction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMotorId) return;
    setPredicting(true);
    setMlError(null);
    try {
      const payload =
        inputMode === 'latest'
          ? { motorId: selectedMotorId }
          : inputMode === 'historical'
          ? { motorId: selectedMotorId, readingId: selectedReadingId }
          : {
              motorId: selectedMotorId,
              vibration: Number(customValues.vibration),
              temperature: Number(customValues.temperature),
              speed: Number(customValues.speed),
              current: Number(customValues.current),
            };
      const res = await api.runPrediction(payload);
      setLatestPrediction(res.prediction);
      setHistory((prev) => [res.prediction, ...prev.slice(0, 24)]);
    } catch (err: any) {
      setMlError(err?.message || 'Prediction request failed.');
    } finally {
      setPredicting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Diagnostics</h1>
          <p className="text-xs text-slate-400">
            Random Forest fault classification, sensor feature attribution, and maintenance guidance
          </p>
        </div>
        <button
          onClick={loadData}
          className="inline-flex items-center gap-2 rounded-xl border border-[#222834] bg-[#141820] px-3.5 py-2 text-xs font-medium text-slate-300 hover:border-cyan-500/50"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh ML Status
        </button>
      </div>

      {mlError && (
        <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <div>
              <div className="font-semibold">Python ML Service Unavailable</div>
              <p className="mt-1 text-amber-200/80">{mlError}</p>
            </div>
          </div>
          <button
            onClick={loadData}
            className="rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/30"
          >
            Retry Connection
          </button>
        </div>
      )}

      {/* Top Grid: Prediction Runner + Latest Result & Feature Contributions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Runner Form */}
        <form
          onSubmit={handleRunPrediction}
          className="bg-industrial-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-4"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[#FF6B1A]" />
              <h2 className="text-sm font-semibold text-white">Run Fault Inference</h2>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Target Motor</label>
              <select
                value={selectedMotorId}
                onChange={(e) => setSelectedMotorId(e.target.value)}
                className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-sm text-white"
              >
                {motors.map((m) => (
                  <option key={m.motorId} value={m.motorId}>
                    {m.motorId} — {m.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-slate-300">Input Source</label>
              <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#222834] bg-[#0D1015] p-1">
                {[
                  { id: 'latest', label: 'Latest' },
                  { id: 'historical', label: 'Historical' },
                  { id: 'manual', label: 'Manual Test' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setInputMode(opt.id as any)}
                    className={`rounded-lg py-1.5 text-[11px] font-semibold transition ${
                      inputMode === opt.id
                        ? 'bg-[#FF6B1A] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {inputMode === 'historical' && (
              <div>
                <label className="mb-1 block text-xs text-slate-300">Select Saved Reading</label>
                {motorReadings.length === 0 ? (
                  <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-2.5 text-xs text-slate-400">
                    No saved readings for {selectedMotorId}.
                  </div>
                ) : (
                  <select
                    value={selectedReadingId}
                    onChange={(e) => setSelectedReadingId(e.target.value)}
                    className="w-full rounded-xl border border-[#222834] bg-[#0D1015] px-2.5 py-2 font-mono text-xs text-white"
                  >
                    {motorReadings.map((r) => (
                      <option key={r._id} value={r._id}>
                        [{r.dataSource}] {new Date(r.timestamp).toLocaleString()} · V:{r.vibration} T:{r.temperature}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {inputMode === 'manual' && (
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#222834] bg-[#0D1015] p-3">
                <div>
                  <label className="block text-[11px] text-slate-400">Vibration (mm/s)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={customValues.vibration}
                    onChange={(e) =>
                      setCustomValues({ ...customValues, vibration: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-[#222834] bg-[#141820] px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400">Temp (°C)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={customValues.temperature}
                    onChange={(e) =>
                      setCustomValues({ ...customValues, temperature: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-[#222834] bg-[#141820] px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400">Speed (RPM)</label>
                  <input
                    type="number"
                    step="10"
                    value={customValues.speed}
                    onChange={(e) =>
                      setCustomValues({ ...customValues, speed: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-[#222834] bg-[#141820] px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400">Current (A)</label>
                  <input
                    type="number"
                    step="0.5"
                    value={customValues.current}
                    onChange={(e) =>
                      setCustomValues({ ...customValues, current: Number(e.target.value) })
                    }
                    className="mt-1 w-full rounded-lg border border-[#222834] bg-[#141820] px-2.5 py-1.5 font-mono text-xs text-white"
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={
              predicting ||
              !selectedMotorId ||
              (inputMode === 'historical' && !selectedReadingId)
            }
            className="glow-orange-sm mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B1A] py-2.5 text-sm font-semibold text-white hover:bg-[#ff7f3a] disabled:opacity-50"
          >
            <Play className="h-4 w-4" />
            {predicting ? 'Running Inference...' : 'Analyze with Random Forest'}
          </button>
        </form>

        {/* Prediction Output & Feature Contributions */}
        <div className="bg-industrial-card rounded-2xl p-5 lg:col-span-8">
          {!latestPrediction ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center text-xs text-slate-400">
              <BrainCircuit className="mb-2 h-8 w-8 text-slate-600" />
              Run an inference to inspect fault classification and feature contributions.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#222834] pb-4">
                <div>
                  <div className="font-mono text-xs text-slate-400">
                    {latestPrediction.motorId} · {latestPrediction.modelVersion}
                    {latestPrediction.sourceDataSource && ` · Source: ${latestPrediction.sourceDataSource}`}
                  </div>
                  <h3 className="mt-1 text-xl font-bold text-white">
                    {latestPrediction.faultCategory}
                  </h3>
                  <div className="mt-1 text-xs text-slate-400">
                    Predicted at {new Date(latestPrediction.timestamp).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={latestPrediction.predictedCondition} size="md" />
                  <StatusBadge status={latestPrediction.severity} size="md" />
                </div>
              </div>

              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 px-3.5 py-2.5 text-xs text-cyan-200">
                <span className="font-semibold text-cyan-400">Recommended Action: </span>
                {RECOMMENDED_ACTIONS[latestPrediction.faultCategory] ||
                  'Inspect motor subsystem and verify sensor thresholds.'}
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-3">
                  <div className="text-[11px] text-slate-400">Confidence</div>
                  <div className="mt-1 font-mono text-lg font-bold text-cyan-400">
                    {(latestPrediction.confidence * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-3">
                  <div className="text-[11px] text-slate-400">AI Health Score</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#FF6B1A]">
                    {latestPrediction.healthScore}%
                  </div>
                </div>
                <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-3">
                  <div className="text-[11px] text-slate-400">Vib / Temp</div>
                  <div className="mt-1 font-mono text-xs font-semibold text-white">
                    {latestPrediction.inputSnapshot?.vibration ?? '--'} mm/s ·{' '}
                    {latestPrediction.inputSnapshot?.temperature ?? '--'}°C
                  </div>
                </div>
                <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-3">
                  <div className="text-[11px] text-slate-400">Speed / Current</div>
                  <div className="mt-1 font-mono text-xs font-semibold text-white">
                    {latestPrediction.inputSnapshot?.speed ?? '--'} RPM ·{' '}
                    {latestPrediction.inputSnapshot?.current ?? '--'} A
                  </div>
                </div>
              </div>

              {/* Feature Contributions */}
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-300">
                  Feature Contributions &amp; Deviation Impact
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="h-40 rounded-xl border border-[#222834] bg-[#0D1015] p-3">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={latestPrediction.featureContributions}
                        layout="vertical"
                      >
                        <CartesianGrid stroke="#1E2430" horizontal={false} />
                        <XAxis type="number" domain={[0, 1]} stroke="#64748B" fontSize={10} />
                        <YAxis
                          type="category"
                          dataKey="feature"
                          stroke="#94A3B8"
                          fontSize={11}
                          width={80}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#101319',
                            borderColor: '#222834',
                            fontSize: '11px',
                          }}
                        />
                        <Bar dataKey="importance" radius={[0, 4, 4, 0]}>
                          {latestPrediction.featureContributions.map((fc) => (
                            <Cell
                              key={fc.feature}
                              fill={
                                fc.impact === 'critical'
                                  ? '#EF4444'
                                  : fc.impact === 'elevated'
                                  ? '#F59E0B'
                                  : '#06B6D4'
                              }
                            />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2">
                    {latestPrediction.featureContributions.map((fc) => (
                      <div
                        key={fc.feature}
                        className="flex items-center justify-between rounded-xl border border-[#222834] bg-[#0D1015] px-3 py-2 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-white uppercase">
                            {fc.feature}
                          </span>
                          <span className="ml-2 font-mono text-slate-400">({fc.value})</span>
                        </div>
                        <span
                          className={`font-mono text-[11px] uppercase ${
                            fc.impact === 'critical'
                              ? 'text-red-400'
                              : fc.impact === 'elevated'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {fc.impact} · {(fc.importance * 100).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Model Evaluation Section */}
      {modelInfo && (
        <div className="bg-industrial-card rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#222834] pb-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <h2 className="text-sm font-semibold text-white">
                Model Evaluation ({modelInfo.modelVersion})
              </h2>
            </div>
            <div className="font-mono text-xs text-cyan-400">
              Held-Out Test Accuracy: {(modelInfo.accuracy * 100).toFixed(2)}% (
              {modelInfo.testSamples} test / {modelInfo.trainSamples} train samples)
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-3">
              <div className="text-[10px] text-slate-400 uppercase">Algorithm</div>
              <div className="mt-1 font-mono font-semibold text-white">Random Forest</div>
            </div>
            <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-3">
              <div className="text-[10px] text-slate-400 uppercase">Training Samples</div>
              <div className="mt-1 font-mono font-semibold text-white">
                {modelInfo.trainSamples} ({modelInfo.totalSamples} total)
              </div>
            </div>
            <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-3">
              <div className="text-[10px] text-slate-400 uppercase">Synthetic Test Acc.</div>
              <div className="mt-1 font-mono font-semibold text-cyan-400">
                {(modelInfo.accuracy * 100).toFixed(2)}%
              </div>
            </div>
            <div className="rounded-xl border border-[#222834] bg-[#0D1015] p-3">
              <div className="text-[10px] text-slate-400 uppercase">Last Trained</div>
              <div className="mt-1 font-mono text-[11px] text-slate-300">
                {modelInfo.trainedAt ? new Date(modelInfo.trainedAt).toLocaleString() : '--'}
              </div>
            </div>
          </div>

          <p className="mt-3 rounded-xl border border-[#222834] bg-[#0D1015] p-3 text-xs text-slate-300">
            <strong className="text-amber-400">Synthetic Dataset Notice:</strong> {modelInfo.datasetType}.{' '}
            {modelInfo.datasetLimitations}
          </p>

          <div className="mt-4 overflow-x-auto">
            <div className="mb-2 text-xs font-semibold text-slate-300">
              Confusion Matrix (Actual vs. Predicted)
            </div>
            <table className="w-full text-left font-mono text-xs">
              <thead className="border-b border-[#222834] text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Actual \ Pred</th>
                  {modelInfo.labels.map((lbl: string) => (
                    <th key={lbl} className="px-2 py-2 text-center">
                      {lbl.split(' ')[0]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#222834]">
                {modelInfo.confusionMatrix.map((row: number[], rIdx: number) => (
                  <tr key={modelInfo.labels[rIdx]}>
                    <td className="py-2 pr-3 font-semibold text-slate-300">
                      {modelInfo.labels[rIdx]}
                    </td>
                    {row.map((val: number, cIdx: number) => (
                      <td
                        key={cIdx}
                        className={`px-2 py-2 text-center ${
                          rIdx === cIdx ? 'font-bold text-emerald-400' : 'text-slate-500'
                        }`}
                      >
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {modelInfo.classificationReport && (
            <div className="mt-5 overflow-x-auto border-t border-[#222834] pt-4">
              <div className="mb-2 text-xs font-semibold text-slate-300">
                Classification Report (Precision / Recall / F1-Score)
              </div>
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-[#222834] text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Class</th>
                    <th className="px-2 py-2 text-right">Precision</th>
                    <th className="px-2 py-2 text-right">Recall</th>
                    <th className="px-2 py-2 text-right">F1-Score</th>
                    <th className="px-2 py-2 text-right">Support</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#222834]">
                  {modelInfo.labels.map((lbl: string) => {
                    const row = modelInfo.classificationReport[lbl];
                    if (!row) return null;
                    return (
                      <tr key={lbl}>
                        <td className="py-1.5 pr-3 text-slate-300">{lbl}</td>
                        <td className="px-2 py-1.5 text-right text-cyan-400">
                          {(row.precision * 100).toFixed(1)}%
                        </td>
                        <td className="px-2 py-1.5 text-right text-cyan-400">
                          {(row.recall * 100).toFixed(1)}%
                        </td>
                        <td className="px-2 py-1.5 text-right text-emerald-400">
                          {(row['f1-score'] * 100).toFixed(1)}%
                        </td>
                        <td className="px-2 py-1.5 text-right text-slate-400">{row.support}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Prediction History */}
      <div className="bg-industrial-card overflow-hidden rounded-2xl">
        <div className="border-b border-[#222834] px-5 py-3.5 text-sm font-semibold text-white">
          Prediction History
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#222834] bg-[#0F1218] text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Motor</th>
                <th className="px-4 py-3">Condition</th>
                <th className="px-4 py-3">Fault Category</th>
                <th className="px-4 py-3">Confidence</th>
                <th className="px-4 py-3">Health</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#222834]">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    No prediction history available.
                  </td>
                </tr>
              ) : (
                history.map((p) => (
                  <tr key={p._id} className="hover:bg-[#181D26]/50">
                    <td className="px-4 py-2.5 font-mono text-slate-400">
                      {new Date(p.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 font-mono font-bold text-[#FF6B1A]">
                      {p.motorId}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={p.predictedCondition} />
                    </td>
                    <td className="px-4 py-2.5 text-white">{p.faultCategory}</td>
                    <td className="px-4 py-2.5 font-mono text-cyan-400">
                      {(p.confidence * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-2.5 font-mono text-white">{p.healthScore}%</td>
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
