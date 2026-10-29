import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { Shield, X, Play, RotateCcw } from 'lucide-react';

export const AdminPortalModal: React.FC = () => {
  const {
    showAdminModal,
    setShowAdminModal,
    queueList,
    advanceQueue,
    resetQueue,
    estimatedWait,
  } = useApp();

  if (!showAdminModal) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900">Barber Admin Portal</h3>
              <p className="text-[10px] text-slate-400 font-medium">Chair 1 · Yassine</p>
            </div>
          </div>
          <button
            onClick={() => setShowAdminModal(false)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Queue Overview */}
        <div className="my-4">
          <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-2">
            <span>Live Shop Queue</span>
            <span>Est. Wait: {estimatedWait}m</span>
          </div>

          <div className="bg-slate-50 rounded-2xl p-2.5 border border-slate-100 space-y-1.5 max-h-48 overflow-y-auto">
            {queueList.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between p-2 rounded-xl text-xs ${
                  item.isUser
                    ? 'bg-amber-100/70 text-amber-950 font-bold border border-amber-200'
                    : 'bg-white text-slate-700'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-[11px] min-w-[20px] text-slate-500">
                    {item.number}
                  </span>
                  <span className="truncate">{item.name || `Client ${item.number}`}</span>
                  {item.isUser && (
                    <span className="bg-amber-300 text-amber-900 text-[9px] px-1.5 py-0.5 rounded-sm font-bold">
                      YOU
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      item.status === 'In service'
                        ? 'bg-emerald-500'
                        : item.status === 'Finished'
                        ? 'bg-slate-400'
                        : 'bg-amber-500'
                    }`}
                  />
                  <span className="text-[10px] font-semibold text-slate-500">
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Controls for Barber */}
        <div className="space-y-2 pt-2">
          <button
            onClick={advanceQueue}
            className="w-full py-3 bg-slate-950 hover:bg-slate-900 text-white font-bold text-xs rounded-xl flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>Call Next Client (Advance Queue)</span>
          </button>

          <button
            onClick={resetQueue}
            className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Demo Queue</span>
          </button>
        </div>
      </div>
    </div>
  );
};
