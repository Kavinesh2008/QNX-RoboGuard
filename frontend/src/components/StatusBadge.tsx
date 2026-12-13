import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
  pulse?: boolean;
}

const STATUS_STYLES: Record<string, string> = {
  HEALTHY: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  NORMAL: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  ONLINE: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  CONNECTED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  RESOLVED: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  CONTINUE: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  QNX_LIVE: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/35',

  WARNING: 'bg-amber-500/15 text-amber-400 border-amber-500/35',
  ABNORMAL: 'bg-amber-500/15 text-amber-400 border-amber-500/35',
  ACKNOWLEDGED: 'bg-amber-500/15 text-amber-400 border-amber-500/35',
  REDUCE_LOAD: 'bg-amber-500/15 text-amber-400 border-amber-500/35',
  SIMULATION: 'bg-[#FF6B1A]/15 text-[#FF8A47] border-[#FF6B1A]/35',

  CRITICAL: 'bg-red-500/15 text-red-400 border-red-500/40',
  EMERGENCY_STOP: 'bg-red-500/20 text-red-400 border-red-500/50',
  OPEN: 'bg-red-500/15 text-red-400 border-red-500/35',
  UNAVAILABLE: 'bg-red-500/15 text-red-400 border-red-500/35',
  DISCONNECTED: 'bg-red-500/15 text-red-400 border-red-500/35',

  OFFLINE: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
  INFO: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
};

const DOT_COLORS: Record<string, string> = {
  HEALTHY: 'bg-emerald-400',
  NORMAL: 'bg-emerald-400',
  ONLINE: 'bg-emerald-400',
  CONNECTED: 'bg-emerald-400',
  CONTINUE: 'bg-emerald-400',
  QNX_LIVE: 'bg-cyan-400',
  WARNING: 'bg-amber-400',
  ABNORMAL: 'bg-amber-400',
  REDUCE_LOAD: 'bg-amber-400',
  SIMULATION: 'bg-[#FF6B1A]',
  CRITICAL: 'bg-red-400',
  EMERGENCY_STOP: 'bg-red-400',
  OPEN: 'bg-red-400',
  UNAVAILABLE: 'bg-red-400',
  DISCONNECTED: 'bg-red-400',
  OFFLINE: 'bg-slate-400',
  INFO: 'bg-cyan-400',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm', pulse = false }) => {
  const key = (status || 'OFFLINE').toUpperCase();
  const style = STATUS_STYLES[key] || STATUS_STYLES.OFFLINE;
  const dot = DOT_COLORS[key] || 'bg-slate-400';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-mono font-medium tracking-wide uppercase ${
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      } ${style}`}
    >
      <span className="relative flex h-1.5 w-1.5">
        {pulse && (
          <span
            className={`absolute inline-flex h-full w-full animate-ping rounded-full opacity-75 ${dot}`}
          />
        )}
        <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${dot}`} />
      </span>
      {key.replace('_', ' ')}
    </span>
  );
};
