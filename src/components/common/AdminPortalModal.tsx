import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { Shield, X, Bell, RotateCcw } from 'lucide-react';

export const AdminPortalModal: React.FC = () => {
  const {
    user,
    showAdminModal,
    setShowAdminModal,
    barberDailyQueue,
    notifyNextCustomer,
    resetBarberQueue,
    setScreen,
  } = useApp();

  if (!showAdminModal || !user || user.role !== 'barber') {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Barber Back-Office</h3>
              <p className="text-[10px] text-slate-400 font-medium">
                {barberDailyQueue
                  ? `Chair ${barberDailyQueue.chairNumber} · ${barberDailyQueue.barberName}`
                  : 'Daily Queue Overview'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowAdminModal(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="my-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-2">
            <span>Today's Live Queue</span>
            <span>
              {barberDailyQueue
                ? `Est. Wait: ${barberDailyQueue.estimatedWaitMinutes}m`
                : 'Sign in as Barber'}
            </span>
          </div>

          <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-100 space-y-1.5 max-h-48 overflow-y-auto">
            {barberDailyQueue && barberDailyQueue.customers.length > 0 ? (
              barberDailyQueue.customers.map((item) => (
                <div
                  key={item.appointmentId}
                  className="flex items-center justify-between p-2 rounded-xl text-xs bg-white text-slate-700"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-extrabold text-[11px] min-w-[24px] text-slate-500">
                      #{item.queueNumber}
                    </span>
                    <span className="truncate font-semibold">{item.clientName}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        item.queueStatus === 'in_service'
                          ? 'bg-emerald-500'
                          : item.queueStatus === 'completed'
                          ? 'bg-slate-400'
                          : 'bg-amber-500'
                      }`}
                    />
                    <span className="text-[10px] font-semibold text-slate-500 capitalize">
                      {item.queueStatus.replace('_', ' ')}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 text-center py-4">
                Open the full Back-Office portal to manage today's queue.
              </p>
            )}
          </div>
        </div>

        <div className="space-y-2 pt-2">
          {barberDailyQueue && (
            <button
              onClick={() => void notifyNextCustomer()}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Notify Next Eligible Client</span>
            </button>
          )}

          <button
            onClick={() => {
              setShowAdminModal(false);
              setScreen('admin');
            }}
            className="w-full py-3 bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-amber-400" />
            <span>Open Full Barber Back-Office</span>
          </button>

          {barberDailyQueue && (
            <button
              onClick={() => void resetBarberQueue(false)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Daily Queue</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
