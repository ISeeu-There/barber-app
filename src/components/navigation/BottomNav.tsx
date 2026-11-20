import React from 'react';
import { motion } from 'motion/react';
import { Home, Calendar, User } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { ScreenType } from '../../types/index.ts';

export const BottomNav: React.FC = () => {
  const { screen, setScreen, appointments } = useApp();

  const upcomingCount = appointments.filter((a) => a.bookingStatus === 'confirmed').length;

  const navItems: {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    target: ScreenType;
    badge?: number;
  }[] = [
    {
      label: 'Home',
      icon: Home,
      target: 'home',
    },
    {
      label: 'Appointments',
      icon: Calendar,
      target: 'appointments',
      badge: upcomingCount > 0 ? upcomingCount : undefined,
    },
    {
      label: 'Profile',
      icon: User,
      target: 'profile',
    },
  ];

  const getActiveIndex = () => {
    if (screen === 'home') return 0;
    if (
      screen === 'appointments' ||
      screen === 'queue' ||
      screen === 'confirmation'
    )
      return 1;
    if (screen === 'profile') return 2;
    return 0;
  };

  const activeIndex = getActiveIndex();

  return (
    <nav
      aria-label="Bottom Navigation"
      className="w-full px-4 pb-3 pt-1 shrink-0 z-30 select-none bg-gradient-to-t from-white via-white/80 to-transparent"
    >
      {/* Floating White Capsule Dock matching design */}
      <div className="w-full bg-white rounded-[26px] p-1.5 shadow-[0_4px_25px_rgba(0,0,0,0.06)] border border-slate-100/90 relative flex items-center overflow-hidden">
        {/* Single Sliding Dark Active Pill - Strictly Horizontal Glide */}
        <motion.div
          className="absolute top-1.5 bottom-1.5 rounded-[20px] bg-slate-950 shadow-sm pointer-events-none"
          initial={false}
          animate={{
            left: `calc(6px + ${activeIndex} * ((100% - 12px) / 3))`,
            width: 'calc((100% - 12px) / 3)',
          }}
          transition={{
            type: 'spring',
            stiffness: 480,
            damping: 36,
            mass: 0.8,
          }}
        />

        {navItems.map((item, idx) => {
          const active = activeIndex === idx;
          const Icon = item.icon;

          return (
            <button
              key={item.target}
              type="button"
              onClick={() => setScreen(item.target)}
              className="relative z-10 flex-1 h-[58px] rounded-[20px] flex flex-col items-center justify-center cursor-pointer select-none active:scale-[0.96] transition-transform"
            >
              {/* Icon Container with Badge */}
              <div className="relative flex items-center justify-center">
                <Icon
                  className={`w-5 h-5 transition-colors ${
                    active ? 'text-white stroke-[2.2]' : 'text-slate-500 stroke-[1.8]'
                  }`}
                />

                {/* Notification Badge */}
                {item.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -right-2 text-[9.5px] font-black w-4 h-4 rounded-full flex items-center justify-center border-[1.5px] shadow-xs transition-colors ${
                      active
                        ? 'bg-amber-400 text-slate-950 border-slate-950'
                        : 'bg-slate-950 text-white border-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </div>

              {/* Text Label */}
              <span
                className={`text-[11px] mt-1 tracking-tight truncate max-w-full leading-none transition-colors ${
                  active ? 'font-bold text-white' : 'font-medium text-slate-500'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
