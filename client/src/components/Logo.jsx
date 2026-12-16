import { useId } from 'react';

// Escudo de LeadRadar (provisional, a la espera del logo definitivo)
export default function Logo({ size = 32 }) {
  const id = useId();
  const gradient = `logo-${id}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#00E5FF" />
          <stop offset="0.55" stopColor="#3A6BFF" />
          <stop offset="1" stopColor="#00F59B" />
        </linearGradient>
      </defs>
      <path
        d="M50 8 L86 21 V50 C86 72 70 86 50 94 C30 86 14 72 14 50 V21 Z"
        fill="#0B1A2E"
        stroke={`url(#${gradient})`}
        strokeWidth="6"
        strokeLinejoin="round"
      />
      <path
        d="M33 40 L50 33 L67 40 M33 40 L50 52 L67 40 M33 60 L50 52 L67 60 M50 33 V71 M33 60 L50 71 L67 60"
        fill="none"
        stroke="#3A6BFF"
        strokeWidth="2.5"
      />
      <circle cx="50" cy="33" r="4.5" fill="#3A6BFF" />
      <circle cx="50" cy="52" r="4.5" fill="#3A6BFF" />
      <circle cx="50" cy="71" r="4.5" fill="#3A6BFF" />
      <circle cx="33" cy="40" r="4" fill="#00E5FF" />
      <circle cx="33" cy="60" r="4" fill="#00E5FF" />
      <circle cx="67" cy="40" r="4" fill="#00F59B" />
      <circle cx="67" cy="60" r="4" fill="#00F59B" />
    </svg>
  );
}
