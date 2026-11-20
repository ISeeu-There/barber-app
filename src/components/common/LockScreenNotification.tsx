import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { BarberPoleIcon } from './BarberPoleIcon.tsx';
import { X, ExternalLink } from 'lucide-react';

export const LockScreenNotification: React.FC = () => {
  const {
    showLockScreenNotification,
    setShowLockScreenNotification,
    clientLiveQueue,
    latestNotificationBanner,
    setScreen,
  } = useApp();

  if (!showLockScreenNotification) return null;

  const isInService = clientLiveQueue?.queueStatus === 'in_service';
  const isNotified = clientLiveQueue?.isNotified || Boolean(latestNotificationBanner);

  const title =
    latestNotificationBanner?.title ||
    (isInService
      ? "It's Your Turn! Please step to the chair."
      : isNotified
      ? "It's almost your turn!"
      : `Ticket #${clientLiveQueue?.queueNumber ?? ''} Queue Update`);

  const body =
    latestNotificationBanner?.message ||
    (isInService
      ? `${clientLiveQueue?.barber.name || 'Your barber'} is ready for you now at Chair ${
          clientLiveQueue?.barber.chairNumber ?? 1
        }.`
      : isNotified
      ? "It's almost your turn! Please head to the barbershop."
      : clientLiveQueue
      ? `${clientLiveQueue.peopleAhead} people ahead of you. Estimated wait: ~${clientLiveQueue.estimatedWaitMinutes} min.`
      : 'Your barber queue status will appear here in real time.');

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-8 px-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-slate-900/95 text-white border border-white/20 rounded-3xl p-4 max-w-sm w-full shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-4 duration-300">
        <div className="flex items-center justify-between pb-2 border-b border-white/10 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-md bg-white/20 flex items-center justify-center p-0.5">
              <BarberPoleIcon className="w-3.5 h-3.5" />
            </div>
            <span className="font-bold tracking-wider uppercase text-[10px] text-white/90">
              Barberly
            </span>
            <span className="text-white/40">·</span>
            <span className="text-[11px] text-white/60">now</span>
          </div>

          <button
            onClick={() => setShowLockScreenNotification(false)}
            className="text-white/60 hover:text-white p-1 rounded-full cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="pt-3 pb-2">
          <h4 className="text-sm font-bold text-white">{title}</h4>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{body}</p>
        </div>

        <div className="flex items-center gap-2 pt-2">
          <button
            onClick={() => {
              setShowLockScreenNotification(false);
              setScreen('queue');
            }}
            className="flex-1 py-2 px-3 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Open Live Queue</span>
          </button>
          <button
            onClick={() => setShowLockScreenNotification(false)}
            className="py-2 px-4 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
};
