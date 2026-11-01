import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { Sparkles } from 'lucide-react';

export const DeviceFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { notificationToast, setNotificationToast } = useApp();

  return (
    <div className="w-full h-full min-h-dvh flex items-center justify-center bg-slate-950 sm:p-4 select-none">
      {/* App Container: True full-screen on mobile, sleek frame on large desktop monitors */}
      <div className="relative w-full h-full min-h-dvh sm:min-h-0 sm:max-w-[425px] sm:h-[900px] sm:max-h-[96vh] bg-white sm:rounded-[40px] sm:shadow-[0_25px_70px_rgba(0,0,0,0.6)] sm:border sm:border-slate-800/80 flex flex-col overflow-hidden">
        {/* App Content */}
        <div className="relative w-full h-full flex flex-col flex-1 overflow-hidden bg-white">
          {children}
        </div>

        {/* Global Toast Notification */}
        {notificationToast && (
          <div className="absolute top-4 left-4 right-4 z-50 bg-slate-900/95 backdrop-blur-md border border-amber-400/50 text-amber-300 text-xs font-semibold py-3 px-4 rounded-2xl shadow-2xl flex items-center justify-between animate-in fade-in slide-in-from-top-4 duration-200">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{notificationToast}</span>
            </div>
            <button
              onClick={() => setNotificationToast(null)}
              className="text-slate-400 hover:text-white p-1 rounded-lg"
              aria-label="Close notification"
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
