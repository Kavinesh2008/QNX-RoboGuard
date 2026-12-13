import React from 'react';
import { ArrowUpRight, ShieldAlert } from 'lucide-react';
import type { Motor } from '../types';
import { HealthArcGauge } from './HealthArcGauge';
import { StatusBadge } from './StatusBadge';

interface MotorHeroCardProps {
  motor: Motor | null;
  onInspect?: (motorId: string) => void;
  onEvaluateSafety?: (motor: Motor) => void;
}

export const MotorHeroCard: React.FC<MotorHeroCardProps> = ({
  motor,
  onInspect,
  onEvaluateSafety,
}) => {
  if (!motor) {
    return (
      <div className="bg-industrial-card flex h-full flex-col items-center justify-center rounded-2xl p-6 text-center">
        <p className="text-sm text-slate-400">Select a motor channel to inspect unit telemetry.</p>
      </div>
    );
  }

  const accentColor =
    motor.status === 'CRITICAL'
      ? '#EF4444'
      : motor.status === 'WARNING'
      ? '#F59E0B'
      : '#FF6B1A';

  const r = motor.latestReading;

  return (
    <div className="bg-industrial-card relative flex h-full flex-col justify-between overflow-hidden rounded-2xl p-6">
      {/* Subtle top atmospheric glow */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-64 -translate-x-1/2 rounded-full opacity-20 blur-3xl"
        style={{ background: accentColor }}
      />

      {/* Top Header */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs tracking-widest text-slate-400 uppercase">
            {motor.type}
          </span>
        </div>
        <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-white">
          {motor.motorId}
        </h3>
        <div className="mt-2 flex items-center gap-2">
          <StatusBadge status={motor.status} pulse={motor.status !== 'OFFLINE'} />
        </div>
      </div>

      {/* Custom SVG Industrial Robotic Motor Unit */}
      <div className="relative z-10 my-4 flex items-center justify-center">
        <svg viewBox="0 0 240 160" className="h-36 w-56 drop-shadow-[0_14px_24px_rgba(0,0,0,0.65)]">
          <defs>
            <linearGradient id="motor-body" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2A313E" />
              <stop offset="50%" stopColor="#171B24" />
              <stop offset="100%" stopColor="#0E1117" />
            </linearGradient>
            <linearGradient id="motor-shaft" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="50%" stopColor="#475569" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>

          {/* Mounting base */}
          <rect x="44" y="128" width="142" height="14" rx="4" fill="#141820" stroke="#2A3140" />
          {/* Cooling fins / Stator housing */}
          <rect x="52" y="34" width="126" height="94" rx="12" fill="url(#motor-body)" stroke="#2F3747" strokeWidth="1.5" />
          {[48, 60, 72, 84, 96, 108].map((y) => (
            <line key={y} x1="66" y1={y} x2="154" y2={y} stroke="#0B0E14" strokeWidth="3" strokeLinecap="round" />
          ))}

          {/* Illuminated edge strip (Phoenix inspired) */}
          <path
            d="M 56 44 L 56 118"
            stroke={accentColor}
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M 174 44 L 174 118"
            stroke={accentColor}
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.9"
          />

          {/* Top terminal junction box */}
          <rect x="86" y="18" width="58" height="18" rx="4" fill="#1E2430" stroke="#334155" />
          <circle cx="115" cy="27" r="3" fill={accentColor} />

          {/* Rotor shaft */}
          <rect x="178" y="68" width="40" height="26" rx="3" fill="url(#motor-shaft)" stroke="#475569" />
          <rect x="206" y="72" width="14" height="18" rx="2" fill="#64748B" />

          {/* Encoder cap */}
          <rect x="34" y="50" width="18" height="62" rx="6" fill="#161B23" stroke="#2D3545" />
        </svg>
      </div>

      {/* Action Controls */}
      <div className="relative z-10 flex items-center justify-center gap-3">
        {onEvaluateSafety && (
          <button
            onClick={() => onEvaluateSafety(motor)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A3140] bg-[#1A1F29] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-[#FF6B1A]/60 hover:text-white"
            title="Run QNX Safety Evaluation"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[#FF6B1A]" />
            Safety Check
          </button>
        )}
        {onInspect && (
          <button
            onClick={() => onInspect(motor.motorId)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B1A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#ff7f3a]"
          >
            Live View <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Divider */}
      <div className="my-4 border-t border-[#222834]" />

      {/* Arc Gauge */}
      <div className="relative z-10 flex flex-col items-center">
        <HealthArcGauge
          score={motor.healthScore ?? 0}
          label="MOTOR HEALTH"
          sublabel={motor.location}
          size={172}
        />

        <div className="mt-4 grid w-full grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-[#222834] bg-[#0F1218] px-3 py-2">
            <div className="text-[10px] text-slate-500 uppercase">Speed</div>
            <div className="mt-0.5 font-mono font-semibold text-white tabular-nums">
              {r ? `${Math.round(r.speed)} RPM` : '--'}
            </div>
          </div>
          <div className="rounded-lg border border-[#222834] bg-[#0F1218] px-3 py-2">
            <div className="text-[10px] text-slate-500 uppercase">Current</div>
            <div className="mt-0.5 font-mono font-semibold text-white tabular-nums">
              {r ? `${r.current.toFixed(1)} A` : '--'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
