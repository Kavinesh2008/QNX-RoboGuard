import React from 'react';

interface HealthArcGaugeProps {
  score: number;
  label?: string;
  sublabel?: string;
  size?: number;
}

export const HealthArcGauge: React.FC<HealthArcGaugeProps> = ({
  score,
  label = 'HEALTH INDEX',
  sublabel,
  size = 180,
}) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2 - 6;
  const cx = size / 2;
  const cy = size / 2 + 12;

  // 180-degree semi-circle arc
  const circumference = Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  const arcColor =
    clamped >= 80
      ? '#FF6B1A'
      : clamped >= 55
      ? '#F59E0B'
      : '#EF4444';

  return (
    <div className="flex flex-col items-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size * 0.65 }}>
        <svg width={size} height={size * 0.65} viewBox={`0 0 ${size} ${size * 0.65}`} className="overflow-visible">
          <defs>
            <linearGradient id="rg-arc-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={arcColor} />
              <stop offset="100%" stopColor={clamped >= 80 ? '#FF9A52' : arcColor} />
            </linearGradient>
            <filter id="rg-arc-glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Background track */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="#222834"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />

          {/* Active progress arc */}
          <path
            d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
            fill="none"
            stroke="url(#rg-arc-grad)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            filter="url(#rg-arc-glow)"
            className="transition-all duration-700 ease-out"
          />
        </svg>

        <div className="absolute bottom-1 flex flex-col items-center text-center">
          <span className="font-mono text-3xl font-bold tracking-tight text-white tabular-nums">
            {clamped}%
          </span>
          <span className="text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
            {label}
          </span>
        </div>
      </div>

      <div className="mt-1 flex w-full max-w-[170px] items-center justify-between text-[11px] font-mono text-slate-500">
        <span>0%</span>
        {sublabel && <span className="text-slate-400">{sublabel}</span>}
        <span>100%</span>
      </div>
    </div>
  );
};
