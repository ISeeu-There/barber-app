import React, { useState } from 'react';
import { ArrowLeft, RotateCw, Clock, Scissors, Info, Bell, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const QueueScreen: React.FC = () => {
  const {
    setScreen,
    queueList,
    estimatedWait,
    setShowLockScreenNotification,
    setNotificationToast,
  } = useApp();

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setNotificationToast('Queue status refreshed.');
    }, 600);
  };

  // Find user's position
  const userEntry = queueList.find((q) => q.isUser);
  const userNumber = userEntry?.number || '#3';
  const userIndex = queueList.findIndex((q) => q.isUser);
  const inServiceIndex = queueList.findIndex((q) => q.status === 'In service');
  const isUserInService = userEntry?.status === 'In service';

  // Completed or in-service items for the list
  const finishedOrInService = queueList.filter(
    (q) => q.status === 'Finished' || q.status === 'In service'
  );

  // Calculate live progress percentage along 5 nodes (indices 0 to 4)
  const activeIndex = inServiceIndex !== -1 ? inServiceIndex : 0;
  const progressPercent = Math.min(100, Math.max(0, (activeIndex / 4) * 100));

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

          <h1 className="text-base font-extrabold text-slate-900 tracking-tight">
            Live Queue
          </h1>

          <button
            onClick={handleRefresh}
            className={`w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer ${
              isRefreshing ? 'animate-spin text-slate-950' : ''
            }`}
            aria-label="Refresh queue"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Enhanced Dark Hero Card */}
        <div className="bg-slate-950 text-white rounded-3xl p-6 shadow-xl mb-4 border border-slate-800/80 relative overflow-hidden">
          {/* Subtle warm ambient glow behind active node */}
          <div className="absolute top-0 right-1/4 w-36 h-36 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Card Header & Status Callout */}
          <div className="text-center mb-7 relative z-10">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 block mb-1">
              Your Queue Status
            </span>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white">
              You're {userNumber}
            </h2>

            <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-800 text-xs font-semibold">
              {isUserInService ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-emerald-300 font-extrabold">It's your turn! Step to chair</span>
                </>
              ) : estimatedWait <= 5 ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                  <span className="text-amber-300 font-bold">You're up next! Ready at the chair</span>
                </>
              ) : (
                <>
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="text-slate-300 font-medium">Your turn is coming soon</span>
                </>
              )}
            </div>
          </div>

          {/* Stepper Progress Bar */}
          <div className="px-1 pt-4 pb-2 relative z-10">
            <div className="relative flex items-center justify-between">
              {/* Background Timeline Connector Track */}
              <div className="absolute left-4 right-4 top-5 -translate-y-1/2 h-1 bg-slate-800/90 rounded-full z-0 overflow-hidden">
                {/* Active Dynamic Progress Fill */}
                <div
                  className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-amber-500 transition-all duration-500 ease-out shadow-[0_0_8px_rgba(251,191,36,0.5)]"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>

              {/* Dynamic Queue Nodes (5 steps) */}
              {queueList.slice(0, 5).map((entry, index) => {
                const isFinished = entry.status === 'Finished';
                const isInService = entry.status === 'In service';
                const isUserNode = entry.isUser;

                return (
                  <div key={entry.id} className="relative z-10 flex flex-col items-center">
                    {/* Floating User Pill */}
                    {isUserNode && (
                      <span className="absolute -top-6 px-2 py-0.5 bg-amber-400 text-slate-950 text-[9px] font-black rounded-full uppercase tracking-wider shadow-sm whitespace-nowrap animate-in fade-in zoom-in-95 duration-200">
                        {isInService ? 'You • In Chair' : 'You'}
                      </span>
                    )}

                    {/* Step Circle */}
                    {isFinished ? (
                      <div className="w-10 h-10 rounded-full bg-slate-900 border-2 border-emerald-500 text-emerald-400 flex items-center justify-center shadow-md">
                        <Check className="w-4 h-4 stroke-[3]" />
                      </div>
                    ) : isInService ? (
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center shadow-lg transition-all ${
                          isUserNode
                            ? 'bg-amber-400 text-slate-950 ring-4 ring-amber-400/35 shadow-[0_0_20px_rgba(251,191,36,0.6)] animate-pulse'
                            : 'bg-amber-400 text-slate-950 ring-4 ring-amber-400/25'
                        }`}
                      >
                        <Scissors className="w-4 h-4 text-slate-950 stroke-[2.2]" />
                      </div>
                    ) : isUserNode ? (
                      <div className="w-10 h-10 rounded-full bg-slate-900 border-2 border-amber-400 text-amber-400 flex items-center justify-center shadow-md ring-2 ring-amber-400/25">
                        <span className="text-xs font-black">{entry.number}</span>
                      </div>
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-slate-900/90 border border-slate-800 text-slate-500 flex items-center justify-center text-xs font-bold">
                        <span>{entry.number}</span>
                      </div>
                    )}

                    {/* Labels under Node */}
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
                        {entry.number}
                      </span>
                      <span className="text-[9px] font-medium text-slate-500 block -mt-0.5 whitespace-nowrap">
                        {isFinished
                          ? 'Done'
                          : isInService
                          ? 'In Chair'
                          : isUserNode
                          ? 'Up Next'
                          : 'Waiting'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Estimated Wait Card */}
        <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-600">
              <Clock className="w-5 h-5 text-slate-500" />
            </div>
            <span className="text-xs sm:text-sm font-semibold text-slate-600">
              Estimated wait
            </span>
          </div>

          <span className="text-xl font-black text-slate-950">
            ~ {estimatedWait} min
          </span>
        </div>

        {/* Current In Service Section */}
        <div className="mb-5">
          <h3 className="text-sm font-extrabold text-slate-900 mb-2.5">
            Current in service
          </h3>

          <div className="bg-white rounded-3xl p-3 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-1">
            {finishedOrInService.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between py-2 px-3 rounded-2xl text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-slate-400 min-w-[20px]">
                    {item.number}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.status === 'In service' ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                    <span
                      className={
                        item.status === 'In service'
                          ? 'font-bold text-slate-900'
                          : 'font-medium text-slate-600'
                      }
                    >
                      {item.status}
                    </span>
                  </div>
                </div>

                <span className="font-semibold text-slate-400 tabular-nums">
                  {item.time}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Info Callout Banner */}
        <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100 flex items-center gap-3 mb-5">
          <Info className="w-4 h-4 text-slate-400 shrink-0" />
          <p className="text-xs font-medium text-slate-600 leading-tight">
            You'll receive a notification when it's your turn.
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-4 mb-3">
        {/* Preview Lock Screen Notification */}
        <button
          onClick={() => setShowLockScreenNotification(true)}
          className="w-full py-3.5 px-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-900 text-xs sm:text-sm font-bold rounded-2xl shadow-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Bell className="w-4 h-4 text-amber-500" />
          <span>Preview Lock Screen Notification</span>
        </button>
      </div>
    </div>
  );
};
