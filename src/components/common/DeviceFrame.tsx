import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import {
  Smartphone,
  Maximize2,
  Bell,
  RotateCcw,
  Layers,
  Sparkles,
} from 'lucide-react';
import { ScreenType } from '../../types/index.ts';

export const DeviceFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    screen,
    setScreen,
    isPhoneFrame,
    setIsPhoneFrame,
    setShowLockScreenNotification,
    resetQueue,
    notificationToast,
    setNotificationToast,
  } = useApp();

  const screens: { id: ScreenType; label: string }[] = [
    { id: 'splash', label: '1. Splash' },
    { id: 'home', label: '2. Home (Booking)' },
    { id: 'confirmation', label: '3. Confirmed' },
    { id: 'appointments', label: '4. Appointments' },
    { id: 'queue', label: '5. Queue Live' },
    { id: 'profile', label: '6. Profile' },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-start p-3 sm:p-6 antialiased">
      {/* Top Staff Engineering Showcase Toolbar */}
      <header className="w-full max-w-5xl mb-4 bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3 shadow-xl backdrop-blur-md">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          {/* Brand & Architecture Status */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 font-black flex items-center justify-center text-sm shadow-md shadow-amber-400/20">
              B
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-white tracking-tight">
                  Barberly
                </span>
                <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full font-medium">
                  React 19 + Tailwind CSS + Express
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Pixel-perfect implementation of provided mobile designs with live queue state
              </p>
            </div>
          </div>

          {/* Quick Screen Nav Bar */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full p-1 bg-slate-950/60 rounded-xl border border-slate-800">
            {screens.map((s) => (
              <button
                key={s.id}
                onClick={() => setScreen(s.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                  screen === s.id
                    ? 'bg-amber-400 text-slate-950 shadow-xs'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Interactive Utility Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowLockScreenNotification(true)}
              title="Trigger Simulated Push Notification"
              className="p-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-amber-300 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Push Alert</span>
            </button>

            <button
              onClick={resetQueue}
              title="Reset Queue State"
              className="p-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              onClick={() => setIsPhoneFrame(!isPhoneFrame)}
              title={isPhoneFrame ? 'Switch to Full Screen View' : 'Switch to iPhone Frame'}
              className="p-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              {isPhoneFrame ? (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Expanded</span>
                </>
              ) : (
                <>
                  <Smartphone className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Phone Bezel</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification Banner */}
      {notificationToast && (
        <div className="fixed top-20 z-50 bg-slate-900 border border-amber-400/50 text-amber-300 text-xs font-bold py-2 px-4 rounded-full shadow-2xl animate-in fade-in slide-in-from-top-2 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{notificationToast}</span>
          <button
            onClick={() => setNotificationToast(null)}
            className="ml-2 text-slate-400 hover:text-white"
          >
            ×
          </button>
        </div>
      )}

      {/* Main Viewport Container */}
      <main className="w-full flex justify-center items-start my-auto">
        {isPhoneFrame ? (
          /* Realistic Smartphone Bezel Mockup (Matches 9:41 mobile screenshots) */
          <div className="relative w-full max-w-[385px] sm:max-w-[400px] h-[835px] max-h-[92vh] bg-slate-900 rounded-[50px] p-[10px] shadow-[0_25px_80px_rgba(0,0,0,0.8),0_0_0_2px_rgba(255,255,255,0.1)] border-[4px] border-slate-800 flex flex-col overflow-hidden transition-all duration-300">
            {/* Phone Speaker Notch / Island */}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 w-28 h-4 bg-slate-950 rounded-full z-40 pointer-events-none flex items-center justify-center">
              <div className="w-10 h-1 bg-slate-800 rounded-full" />
              <div className="w-2.5 h-2.5 rounded-full bg-slate-900 ml-2 border border-slate-800" />
            </div>

            {/* Inner Phone Screen Content */}
            <div className="relative w-full h-full bg-white rounded-[40px] overflow-hidden flex flex-col shadow-inner">
              {children}
            </div>

            {/* Bottom Home Indicator Bar */}
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-1 bg-slate-900/50 rounded-full pointer-events-none z-40" />
          </div>
        ) : (
          /* Responsive Expanded Viewport */
          <div className="w-full max-w-md h-[835px] max-h-[92vh] bg-white text-slate-900 rounded-3xl shadow-2xl overflow-hidden border border-slate-800 transition-all duration-300 flex flex-col">
            {children}
          </div>
        )}
      </main>

      {/* Engineering Footer info */}
      <footer className="w-full max-w-5xl mt-4 flex flex-col sm:flex-row items-center justify-between text-[11px] text-slate-500 gap-2 px-2">
        <div className="flex items-center gap-2">
          <span>Barberly UI Engine</span>
          <span>·</span>
          <span>Components: 6 Screen Views, 3 Modals, Bottom Navigation</span>
        </div>
        <div className="flex items-center gap-2">
          <span>Backend: Express.js routes scaffolded in</span>
          <code className="text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded text-[10px]">
            /src/server/
          </code>
        </div>
      </footer>
    </div>
  );
};
