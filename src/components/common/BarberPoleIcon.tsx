import React from 'react';

export const BarberPoleIcon: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => {
  return (
    <svg
      viewBox="0 0 36 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Top Cap */}
      <circle cx="18" cy="6" r="4.5" fill="#FFFFFF" fillOpacity="0.9" />
      <rect x="12" y="9" width="12" height="3" rx="1.5" fill="#E2E8F0" />

      {/* Main Cylinder with diagonal stripes */}
      <defs>
        <clipPath id="cylinderClip">
          <rect x="13" y="12" width="10" height="24" rx="2" />
        </clipPath>
      </defs>

      <g clipPath="url(#cylinderClip)">
        <rect x="13" y="12" width="10" height="24" fill="#FFFFFF" />
        {/* Diagonal Stripes */}
        <path d="M10 12 L26 22 L26 26 L10 16 Z" fill="#EF4444" />
        <path d="M10 20 L26 30 L26 34 L10 24 Z" fill="#3B82F6" />
        <path d="M10 28 L26 38 L26 42 L10 32 Z" fill="#EF4444" />
        <path d="M10 4 L26 14 L26 18 L10 8 Z" fill="#3B82F6" />
      </g>

      {/* Glass Cylinder Highlight */}
      <rect
        x="13"
        y="12"
        width="10"
        height="24"
        rx="2"
        stroke="#FFFFFF"
        strokeWidth="1.5"
        strokeOpacity="0.8"
        fill="none"
      />

      {/* Bottom Cap */}
      <rect x="12" y="36" width="12" height="3" rx="1.5" fill="#E2E8F0" />
      <path
        d="M15 39 C15 41 21 41 21 39 Z"
        fill="#FFFFFF"
        fillOpacity="0.9"
      />
    </svg>
  );
};
