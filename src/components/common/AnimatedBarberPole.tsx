import React from 'react';
import { motion } from 'motion/react';

interface AnimatedBarberPoleProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isSpinning?: boolean;
  glow?: boolean;
  speed?: 'normal' | 'fast';
}

export const AnimatedBarberPole: React.FC<AnimatedBarberPoleProps> = ({
  size = 'md',
  isSpinning = true,
  glow = true,
  speed = 'normal',
}) => {
  // Dimensions based on size
  const dimensions = {
    sm: { width: 28, height: 48, poleW: 16, poleH: 32 },
    md: { width: 44, height: 72, poleW: 24, poleH: 48 },
    lg: { width: 60, height: 100, poleW: 34, poleH: 68 },
    xl: { width: 80, height: 136, poleW: 46, poleH: 94 },
  }[size];

  const duration = speed === 'fast' ? 0.8 : 1.6;

  return (
    <div
      className={`relative flex flex-col items-center justify-center select-none ${
        glow ? 'drop-shadow-[0_0_20px_rgba(239,68,68,0.35)]' : ''
      }`}
      style={{ width: dimensions.width, height: dimensions.height }}
    >
      {/* Top Chrome Cap Finial */}
      <div className="relative z-20 flex flex-col items-center">
        {/* Sphere Topper */}
        <div
          className="rounded-full bg-gradient-to-b from-amber-100 via-slate-200 to-slate-400 border border-white/60 shadow-md"
          style={{
            width: dimensions.poleW * 0.55,
            height: dimensions.poleW * 0.55,
          }}
        />
        {/* Tiered Crown */}
        <div
          className="rounded-t-sm bg-gradient-to-r from-slate-400 via-slate-100 to-slate-400 shadow-xs"
          style={{
            width: dimensions.poleW * 1.05,
            height: Math.max(3, dimensions.poleH * 0.08),
            marginTop: -1,
          }}
        />
      </div>

      {/* Main Glass Cylinder Container */}
      <div
        className="relative z-10 overflow-hidden rounded-md border border-white/40 shadow-inner bg-slate-950"
        style={{
          width: dimensions.poleW,
          height: dimensions.poleH,
        }}
      >
        {/* Spinning Barber Pole Diagonal Helical Stripes */}
        <div
          className="absolute inset-0 w-full h-[200%]"
          style={{
            backgroundImage: `repeating-linear-gradient(
              -45deg,
              #DC2626 0px,
              #DC2626 8px,
              #FFFFFF 8px,
              #FFFFFF 16px,
              #2563EB 16px,
              #2563EB 24px,
              #FFFFFF 24px,
              #FFFFFF 32px
            )`,
            backgroundSize: '100% 45.25px',
            animation: isSpinning
              ? `barberPoleScroll ${duration}s linear infinite`
              : 'none',
          }}
        />

        {/* Cylinder 3D Cylindrical Shading & Glass Reflection */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(
              to right,
              rgba(0, 0, 0, 0.45) 0%,
              rgba(255, 255, 255, 0.4) 20%,
              rgba(255, 255, 255, 0.1) 40%,
              rgba(0, 0, 0, 0.15) 75%,
              rgba(0, 0, 0, 0.55) 100%
            )`,
          }}
        />

        {/* Vertical Glass Specular Highlight Streak */}
        <div className="absolute left-[20%] top-0 bottom-0 w-[15%] bg-white/40 blur-[0.5px] pointer-events-none" />
      </div>

      {/* Bottom Chrome Cap Finial */}
      <div className="relative z-20 flex flex-col items-center">
        {/* Base Rim */}
        <div
          className="rounded-b-sm bg-gradient-to-r from-slate-400 via-slate-100 to-slate-400 shadow-xs"
          style={{
            width: dimensions.poleW * 1.05,
            height: Math.max(3, dimensions.poleH * 0.08),
            marginBottom: -1,
          }}
        />
        {/* Lower Sphere Drop */}
        <div
          className="rounded-full bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 border border-white/40 shadow-md"
          style={{
            width: dimensions.poleW * 0.45,
            height: dimensions.poleW * 0.45,
          }}
        />
      </div>

      {/* Inline Keyframes style for continuous smooth diagonal rotation */}
      <style>{`
        @keyframes barberPoleScroll {
          0% {
            transform: translateY(0);
          }
          100% {
            transform: translateY(-45.25px);
          }
        }
      `}</style>
    </div>
  );
};
