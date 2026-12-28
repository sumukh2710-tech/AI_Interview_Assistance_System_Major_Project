import React from 'react';

export default function BrandLogo({ size = 34, darkText = false }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="ciaRingGrad" x1="4" y1="6" x2="44" y2="42" gradientUnits="userSpaceOnUse">
            <stop stopColor="#2de4ff" />
            <stop offset="0.5" stopColor="#6f5bf7" />
            <stop offset="1" stopColor="#b05cf9" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="21" fill="url(#ciaRingGrad)" opacity="0.22" />
        <path
          d="M36 16.5C33.4 11.4 28.1 8 22 8C13.2 8 6 15.2 6 24C6 32.8 13.2 40 22 40C28.4 40 33.9 36.2 36.4 30.8"
          stroke="url(#ciaRingGrad)"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M27 17L19 24L27 31"
          stroke="#ffffff"
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="33" cy="24" r="3.4" fill="#2de4ff" />
      </svg>
      <span
        style={{
          fontWeight: 800,
          fontSize: '1.05rem',
          letterSpacing: '-0.02em',
          color: darkText ? '#191c4b' : '#ffffff',
          lineHeight: 1.1,
        }}
      >
        Complete Interview Assistant
      </span>
    </span>
  );
}
