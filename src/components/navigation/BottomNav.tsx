import React from 'react';
import { Home, Calendar, User } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { ScreenType } from '../../types/index.ts';

export const BottomNav: React.FC = () => {
  const { screen, setScreen, appointments } = useApp();

  const upcomingCount = appointments.filter((a) => a.status === 'upcoming').length;

  const navItems: { label: string; icon: React.ReactNode; target: ScreenType; badge?: number }[] = [
    {
      label: 'Home',
      icon: <Home className="w-5 h-5" />,
      target: 'home',
    },
    {
      label: 'My Appointments',
      icon: <Calendar className="w-5 h-5" />,
      target: 'appointments',
      badge: upcomingCount > 0 ? upcomingCount : undefined,
    },
    {
      label: 'Profile',
      icon: <User className="w-5 h-5" />,
      target: 'profile',
    },
  ];

  const isCurrentActive = (target: ScreenType) => {
    if (target === 'home' && screen === 'home') return true;
    if (target === 'appointments' && (screen === 'appointments' || screen === 'queue' || screen === 'confirmation')) return true;
    if (target === 'profile' && screen === 'profile') return true;
    return false;
  };

  return (
    <nav
      aria-label="Bottom Navigation"
      className="mt-4 w-full bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-[0_-8px_25px_rgba(0,0,0,0.04)] px-6 pt-3 pb-[calc(0.6rem+env(safe-area-inset-bottom,0px))] shrink-0 z-30"
    >
      <div className="flex items-center justify-between">
        {navItems.map((item) => {
          const active = isCurrentActive(item.target);
          return (
            <button
              key={item.label}
              onClick={() => setScreen(item.target)}
              className={`flex flex-col items-center justify-center min-w-[72px] min-h-[46px] rounded-xl transition-all ${
                active ? 'text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-600 font-medium'
              }`}
            >
              <div className="relative">
                {item.icon}
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2 bg-slate-950 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[11px] mt-1 tracking-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
