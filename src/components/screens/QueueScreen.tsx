import React, { useState } from 'react';
import { ArrowLeft, RotateCw, Clock, Scissors, Info, Bell, Play } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const QueueScreen: React.FC = () => {
  const {
    setScreen,
    queueList,
    estimatedWait,
    setShowLockScreenNotification,
    advanceQueue,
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

  // Completed or in-service items
  const finishedOrInService = queueList.filter(
    (q) => q.status === 'Finished' || q.status === 'In service'
  );

  return (
    <div className="min-h-full pb-10 pt-safe pt-4 px-5 flex flex-col justify-between bg-white text-slate-900 select-none">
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

          <h1 className="text-base font-extrabold text-slate-900">Queue</h1>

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

        {/* Dark Hero Card */}
        <div className="bg-slate-950 text-white rounded-3xl p-6 shadow-xl mb-4">
          <div className="text-center mb-6">
            <h2 className="text-3xl font-black tracking-tight text-white">
              You're {userNumber}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">
              {estimatedWait === 0 ? "It's your turn right now!" : 'Your turn is coming soon!'}
            </p>
          </div>

          {/* Stepper Progress Bar */}
          <div className="px-2">
            <div className="relative flex items-center justify-between mb-2">
              {/* Timeline Connector Line */}
              <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-1 bg-slate-800 z-0">
                <div
                  className="h-full bg-amber-400 transition-all duration-500"
                  style={{ width: '50%' }}
                />
              </div>

              {/* Node #1 */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md">
                  <Scissors className="w-4 h-4 -rotate-45" />
                </div>
                <span className="text-[11px] font-bold text-slate-400 mt-2">#1</span>
              </div>

              {/* Node #2 */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-md">
                  <Scissors className="w-4 h-4 -rotate-45" />
                </div>
                <span className="text-[11px] font-bold text-slate-400 mt-2">#2</span>
              </div>

              {/* Node #3 (User) */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-9 h-9 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg ring-4 ring-amber-400/30 animate-pulse">
                  <Scissors className="w-4 h-4 -rotate-45" />
                </div>
                <span className="text-[11px] font-black text-amber-400 mt-2">#3</span>
              </div>

              {/* Node #4 */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-9 h-9 rounded-full bg-slate-900 border border-slate-800 text-slate-500 flex items-center justify-center text-xs font-bold">
                  #4
                </div>
                <span className="text-[11px] font-medium text-slate-500 mt-2">#4</span>
              </div>

              {/* Node #5 */}
              <div className="relative z-10 flex flex-col items-center">
                <div className="w-9 h-9 rounded-full bg-slate-900 border border-slate-800 text-slate-500 flex items-center justify-center text-xs font-bold">
                  #5
                </div>
                <span className="text-[11px] font-medium text-slate-500 mt-2">#5</span>
              </div>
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
      <div className="space-y-3">
        {/* Preview Lock Screen Notification */}
        <button
          onClick={() => setShowLockScreenNotification(true)}
          className="w-full py-3.5 px-4 bg-white border border-slate-200/90 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98] text-slate-900 text-xs sm:text-sm font-bold rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Bell className="w-4 h-4 text-amber-500" />
          <span>Preview Lock Screen Notification</span>
        </button>

        {/* Live Simulation Control */}
        <button
          onClick={advanceQueue}
          className="w-full py-2.5 px-3 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5 text-slate-500" />
          <span>Simulate Queue Advance (Next Client)</span>
        </button>
      </div>
    </div>
  );
};
