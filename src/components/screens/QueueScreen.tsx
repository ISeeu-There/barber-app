import React, { useState } from 'react';
import {
  ArrowLeft,
  RotateCw,
  Clock,
  Scissors,
  Info,
  Bell,
  Check,
  CheckCircle2,
  Calendar,
  MapPinCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const QueueScreen: React.FC = () => {
  const {
    setScreen,
    clientLiveQueue,
    refreshLiveQueue,
    checkInAppointment,
    setShowLockScreenNotification,
    setNotificationToast,
  } = useApp();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshLiveQueue();
    setTimeout(() => {
      setIsRefreshing(false);
      setNotificationToast('Live queue synced.');
    }, 350);
  };

  if (!clientLiveQueue) {
    return (
      <div className="min-h-full pb-10 pt-8 px-5 flex flex-col justify-between bg-white text-slate-900 select-none">
        <div>
          <div className="flex items-center justify-between py-2 mb-4">
            <button
              onClick={() => setScreen('appointments')}
              className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="text-base font-extrabold text-slate-900">Live Queue</h1>
            <div className="w-10" />
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-3xl p-8 text-center mt-10">
            <p className="text-sm font-bold text-slate-800">No active queue ticket selected</p>
            <p className="text-xs text-slate-500 mt-1 mb-5">
              Book a daily appointment or open one of your upcoming bookings to track live queue updates.
            </p>
            <button
              onClick={() => setScreen('home')}
              className="px-5 py-3 bg-slate-950 text-white text-xs font-bold rounded-2xl cursor-pointer"
            >
              Book a Daily Visit
            </button>
          </div>
        </div>
      </div>
    );
  }

  const q = clientLiveQueue;
  const visibleNodes = q.entries.slice(0, 5);
  const inServiceIdx = visibleNodes.findIndex((e) => e.status === 'in_service');
  const completedCount = visibleNodes.filter((e) => e.status === 'completed').length;
  const progressDenominator = Math.max(1, visibleNodes.length - 1);
  const activeStep = inServiceIdx !== -1 ? inServiceIdx : Math.min(completedCount, visibleNodes.length - 1);
  const progressPercent = Math.min(100, Math.max(0, (activeStep / progressDenominator) * 100));

  const peopleAheadText =
    q.queueStatus === 'completed'
      ? 'Service completed'
      : q.queueStatus === 'in_service'
      ? 'You are currently in the chair!'
      : q.peopleAhead === 0
      ? '0 people ahead of you — you are next!'
      : q.peopleAhead === 1
      ? '1 person ahead of you'
      : `${q.peopleAhead} people ahead of you`;

  return (
    <div className="min-h-full pb-10 pt-8 px-5 flex flex-col justify-between bg-white text-slate-900 select-none">
      <div>
        {/* Top Header */}
        <div className="flex items-center justify-between py-2 mb-4">
          <button
            onClick={() => setScreen('appointments')}
            className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Back to appointments"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="text-center">
            <h1 className="text-base font-extrabold text-slate-900 tracking-tight">Live Queue</h1>
            <span className="text-[10px] font-bold text-emerald-600 flex items-center justify-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Real-time SSE Connected
            </span>
          </div>

          <button
            onClick={() => void handleRefresh()}
            className={`w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer ${
              isRefreshing ? 'animate-spin text-slate-950' : ''
            }`}
            aria-label="Refresh queue"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Barber & Date Summary */}
        <div className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-2xl p-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-slate-200 shrink-0">
              <img
                src={q.barber.avatar}
                alt={q.barber.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs font-extrabold text-slate-900 truncate">
                {q.barber.name} · Chair {q.barber.chairNumber}
              </h3>
              <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                <span>{q.dateString}</span>
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className="text-[10px] font-bold text-slate-400 block uppercase">Serving</span>
            <span className="text-sm font-black text-slate-900">
              {q.currentServing ? `#${q.currentServing}` : 'Ready'}
            </span>
          </div>
        </div>

        {/* Prominent Notification Banner When Barber Triggers Notify */}
        {q.isNotified && q.queueStatus === 'notified' && (
          <div className="mb-4 bg-emerald-600 text-white rounded-3xl p-4 shadow-lg shadow-emerald-600/20 flex items-start gap-3">
            <div className="w-9 h-9 rounded-2xl bg-white/20 flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 text-white animate-bounce" />
            </div>
            <div>
              <h4 className="text-sm font-black">Barber Called You!</h4>
              <p className="text-xs text-emerald-50 font-medium mt-0.5 leading-snug">
                It's almost your turn! Please head to the barbershop.
              </p>
            </div>
          </div>
        )}

        {/* Enhanced Dark Hero Card */}
        <div className="bg-slate-950 text-white rounded-3xl p-6 shadow-xl mb-4 border border-slate-800/80 relative overflow-hidden">
          <div className="absolute top-0 right-1/4 w-36 h-36 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="text-center mb-6 relative z-10">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-1">
              {q.serviceName}
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              Ticket #{q.queueNumber}
            </h2>
            <p className="text-xs font-extrabold text-amber-400 mt-1.5">{peopleAheadText}</p>

            <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-xs font-semibold">
              {q.queueStatus === 'in_service' ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-emerald-300 font-extrabold">
                    In Service · Chair {q.barber.chairNumber}
                  </span>
                </>
              ) : q.queueStatus === 'completed' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300 font-bold">Service Completed</span>
                </>
              ) : q.isNotified ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-emerald-300 font-bold">
                    Notified — Please head to the shop
                  </span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="text-slate-300 font-medium">
                    {q.currentPosition ? `Position #${q.currentPosition} in active queue` : 'Queued'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Stepper Timeline */}
          {visibleNodes.length > 0 && (
            <div className="px-1 pt-4 pb-2 relative z-10">
              <div className="relative flex items-center justify-between">
                <div className="absolute left-4 right-4 top-5 -translate-y-1/2 h-1 bg-slate-800/90 rounded-full z-0 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-amber-500 transition-all duration-500 ease-out"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                {visibleNodes.map((entry) => {
                  const isFinished = entry.status === 'completed';
                  const isInService = entry.status === 'in_service';
                  const isNotifiedNode = entry.status === 'notified';
                  const isUserNode = entry.isCurrentUser;

                  return (
                    <div key={entry.appointmentId} className="relative z-10 flex flex-col items-center">
                      {isUserNode && (
                        <span className="absolute -top-6 px-2 py-0.5 bg-amber-400 text-slate-950 text-[9px] font-black rounded-full uppercase tracking-wider shadow-sm whitespace-nowrap">
                          {isInService ? 'In Chair' : 'You'}
                        </span>
                      )}

                      {isFinished ? (
                        <div className="w-10 h-10 rounded-full bg-slate-900 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center shadow-md">
                          <Check className="w-4 h-4 stroke-[3]" />
                        </div>
                      ) : isInService ? (
                        <div className="w-10 h-10 rounded-full bg-amber-400 text-slate-950 ring-4 ring-amber-400/30 flex items-center justify-center shadow-lg">
                          <Scissors className="w-4 h-4 text-slate-950 stroke-[2.2]" />
                        </div>
                      ) : isNotifiedNode ? (
                        <div className="w-10 h-10 rounded-full bg-emerald-500 text-white ring-4 ring-emerald-400/30 flex items-center justify-center shadow-md">
                          <Bell className="w-4 h-4" />
                        </div>
                      ) : isUserNode ? (
                        <div className="w-10 h-10 rounded-full bg-slate-900 border-2 border-amber-400 text-amber-400 flex items-center justify-center shadow-md">
                          <span className="text-xs font-black">#{entry.queueNumber}</span>
                        </div>
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-slate-900/90 border border-slate-800 text-slate-500 flex items-center justify-center text-xs font-bold">
                          <span>#{entry.queueNumber}</span>
                        </div>
                      )}

                      <div className="mt-2 text-center">
                        <span
                          className={`text-[11px] block ${
                            isUserNode
                              ? 'font-black text-amber-400'
                              : isInService
                              ? 'font-extrabold text-amber-300'
                              : isFinished
                              ? 'font-semibold text-emerald-400/90'
                              : 'font-medium text-slate-500'
                          }`}
                        >
                          #{entry.queueNumber}
                        </span>
                        <span className="text-[9px] font-medium text-slate-500 block -mt-0.5 whitespace-nowrap">
                          {isFinished
                            ? 'Done'
                            : isInService
                            ? 'In Chair'
                            : isNotifiedNode
                            ? 'Called'
                            : 'Waiting'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Status Grid: Estimated Wait & Check-in Status */}
        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
              <Clock className="w-4 h-4" />
              <span>Est. Wait</span>
            </div>
            <span className="text-xl font-black text-slate-950">
              ~ {q.estimatedWaitMinutes} min
            </span>
          </div>

          <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)]">
            <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold mb-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Arrival</span>
            </div>
            <span
              className={`text-sm font-black ${
                q.isCheckedIn ? 'text-emerald-700' : 'text-amber-600'
              }`}
            >
              {q.isCheckedIn ? 'Checked In' : 'Not Checked In'}
            </span>
          </div>
        </div>

        {/* Check In Action when client arrives at barbershop */}
        {!q.isCheckedIn && q.bookingStatus === 'confirmed' && (
          <button
            type="button"
            onClick={() => void checkInAppointment(q.appointmentId)}
            className="w-full mb-4 py-3.5 px-4 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] text-white text-xs sm:text-sm font-bold rounded-2xl shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <MapPinCheck className="w-4 h-4 text-amber-400" />
            <span>I Have Arrived — Check In Now</span>
          </button>
        )}

        {/* Info Banner */}
        <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 flex items-center gap-3 mb-4">
          <Info className="w-4 h-4 text-slate-400 shrink-0" />
          <p className="text-xs font-medium text-slate-600 leading-tight">
            {q.statusBannerMessage}
          </p>
        </div>
      </div>

      {/* Preview Lock Screen Alert */}
      <div className="mt-2 mb-3">
        <button
          onClick={() => setShowLockScreenNotification(true)}
          className="w-full py-3.5 px-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-900 text-xs sm:text-sm font-bold rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Bell className="w-4 h-4 text-amber-500" />
          <span>View Notification Preview</span>
        </button>
      </div>
    </div>
  );
};
