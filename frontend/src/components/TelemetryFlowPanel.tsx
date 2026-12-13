import React from 'react';
import { Cpu, Plus } from 'lucide-react';
import type { Motor } from '../types';

interface TelemetryFlowPanelProps {
  motors: Motor[];
  selectedMotorId: string | null;
  onSelectMotor: (motorId: string) => void;
  onAddMotorClick?: () => void;
  avgHealthScore: number;
  qnxMode: string;
}

export const TelemetryFlowPanel: React.FC<TelemetryFlowPanelProps> = ({
  motors,
  selectedMotorId,
  onSelectMotor,
  onAddMotorClick,
  avgHealthScore,
  qnxMode,
}) => {
  const displayMotors = motors.slice(0, 5);
  const yPositions = [52, 118, 184, 250, 316];

  const getStrokeColor = (motor: Motor, isSelected: boolean) => {
    if (motor.status === 'CRITICAL') return '#EF4444';
    if (motor.status === 'WARNING') return '#F59E0B';
    if (isSelected) return '#FF6B1A';
    if (motor.status === 'OFFLINE') return '#334155';
    return '#FF6B1A';
  };

  return (
    <div className="bg-industrial-grid relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[#222834] p-5 shadow-xl">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold tracking-widest text-[#FF6B1A] uppercase">
            Real-Time Telemetry Bus
          </span>
          <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-white">
            SENSOR FLOW
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-md border border-[#222834] bg-[#141820] px-2.5 py-1 font-mono text-[11px] text-slate-300">
            MODE: <span className={qnxMode === 'QNX_LIVE' ? 'text-cyan-400' : 'text-[#FF6B1A]'}>{qnxMode}</span>
          </span>
          {onAddMotorClick && (
            <button
              onClick={onAddMotorClick}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3140] bg-[#1A1F29] px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-[#FF6B1A]/60 hover:text-white"
            >
              ADD MOTOR <Plus className="h-3.5 w-3.5 text-[#FF6B1A]" />
            </button>
          )}
        </div>
      </div>

      {/* Flow Visualization */}
      <div className="relative mt-4 grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
        {/* Left: RoboGuard Core Hub */}
        <div className="z-10 flex items-center gap-3 lg:col-span-4">
          <div className="flex flex-1 items-center justify-between rounded-xl border border-[#2A3140] bg-[#141820]/95 p-3.5 shadow-lg">
            <div>
              <div className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
                FLEET CORE
              </div>
              <div className="mt-0.5 font-mono text-2xl font-bold text-white tabular-nums">
                {avgHealthScore}% <span className="text-xs font-normal text-slate-400">AVG</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-400">
                {motors.filter((m) => m.status !== 'OFFLINE').length} / {motors.length} active nodes
              </div>
            </div>
            <div className="glow-orange-sm flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FF6B1A] text-white">
              <Cpu className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* Center SVG Bezier Curves */}
        <div className="hidden h-[340px] lg:col-span-4 lg:block">
          <svg viewBox="0 0 260 368" className="h-full w-full overflow-visible">
            <defs>
              <filter id="flow-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>
            {displayMotors.map((motor, idx) => {
              const targetY = yPositions[idx] ?? 184;
              const isSelected = motor.motorId === selectedMotorId;
              const active = motor.status !== 'OFFLINE';
              const stroke = getStrokeColor(motor, isSelected);
              const d = `M 0 184 C 110 184, 145 ${targetY}, 260 ${targetY}`;
              return (
                <g key={motor.motorId}>
                  <path
                    d={d}
                    fill="none"
                    stroke="#1F242D"
                    strokeWidth={isSelected ? 4 : 3}
                  />
                  {active && (
                    <path
                      d={d}
                      fill="none"
                      stroke={stroke}
                      strokeWidth={isSelected ? 3.5 : 2}
                      strokeOpacity={isSelected ? 0.95 : 0.65}
                      filter={isSelected ? 'url(#flow-glow)' : undefined}
                      className="transition-all duration-300"
                    />
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: Motor Channels */}
        <div className="z-10 flex flex-col gap-2.5 lg:col-span-4">
          {displayMotors.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#2A3140] bg-[#141820]/70 p-6 text-center text-xs text-slate-400">
              No motors registered yet. Add a motor to begin telemetry streaming.
            </div>
          ) : (
            displayMotors.map((motor) => {
              const isSelected = motor.motorId === selectedMotorId;
              const temp = motor.latestReading?.temperature ?? 0;
              const vib = motor.latestReading?.vibration ?? 0;
              const pillColor =
                motor.status === 'CRITICAL'
                  ? 'bg-red-500'
                  : motor.status === 'WARNING'
                  ? 'bg-amber-500'
                  : motor.status === 'OFFLINE'
                  ? 'bg-slate-600'
                  : 'bg-[#FF6B1A]';

              return (
                <button
                  key={motor.motorId}
                  onClick={() => onSelectMotor(motor.motorId)}
                  className={`group flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                    isSelected
                      ? 'border-[#FF6B1A]/70 bg-[#1A1F29] shadow-[0_0_20px_rgba(255,107,26,0.12)]'
                      : 'border-[#222834] bg-[#141820]/90 hover:border-[#343E52]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-white">
                        {motor.motorId}
                      </span>
                      <span className="truncate text-[11px] text-slate-400">{motor.name}</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                      {motor.latestReading
                        ? `${vib.toFixed(2)} mm/s · ${temp.toFixed(1)}°C · ${Math.round(
                            motor.latestReading.speed
                          )} RPM`
                        : 'Awaiting telemetry'}
                    </div>
                  </div>

                  {/* Phoenix-style illuminated pill indicator */}
                  <div className="ml-3 flex h-6 w-12 shrink-0 items-center justify-center rounded-full border border-[#2A3140] bg-[#0B0D10]">
                    <span className={`h-1.5 w-6 rounded-full ${pillColor}`} />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Mini Summary */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#222834]/80 pt-3 text-xs text-slate-400">
        <div className="flex items-center gap-4 font-mono">
          <span>
            HEALTHY:{' '}
            <strong className="text-emerald-400">
              {motors.filter((m) => m.status === 'HEALTHY').length}
            </strong>
          </span>
          <span>
            WARNING:{' '}
            <strong className="text-amber-400">
              {motors.filter((m) => m.status === 'WARNING').length}
            </strong>
          </span>
          <span>
            CRITICAL:{' '}
            <strong className="text-red-400">
              {motors.filter((m) => m.status === 'CRITICAL').length}
            </strong>
          </span>
        </div>
        <span className="text-[11px] text-slate-500">
          Click any motor channel to inspect unit telemetry
        </span>
      </div>
    </div>
  );
};
