import React from 'react';

export default function CircularGauge({
  value = 0,
  label = '',
  size = 132,
  strokeWidth = 11,
  startColor = '#14d2eb',
  endColor = '#6f5bf7',
  sublabel = '',
  pending = false,
}) {
  const safeValue = pending ? 0 : Math.max(0, Math.min(100, Number(value) || 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeValue / 100) * circumference;
  const gradId = `gauge-${label.replace(/\s+/g, '-')}-${size}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <defs>
            <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={startColor} />
              <stop offset="100%" stopColor={endColor} />
            </linearGradient>
          </defs>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="rgba(111, 91, 247, 0.14)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.8s ease' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
          }}
        >
          <span
            style={{
              fontSize: size >= 130 ? '1.85rem' : '1.35rem',
              fontWeight: 800,
              color: '#191c4b',
              lineHeight: 1.05,
            }}
          >
            {pending ? '—' : `${Math.round(safeValue)}%`}
          </span>
          {sublabel && (
            <span style={{ fontSize: '0.72rem', color: '#646b94', marginTop: 3 }}>
              {sublabel}
            </span>
          )}
        </div>
      </div>
      {label && (
        <span style={{ fontSize: '0.84rem', fontWeight: 600, color: '#3b4270', marginTop: 8 }}>
          {label}
        </span>
      )}
    </div>
  );
}
