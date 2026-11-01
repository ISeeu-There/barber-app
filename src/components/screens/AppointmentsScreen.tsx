import React from 'react';
import { ChevronRight, Clock, Users, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { Appointment } from '../../types/index.ts';

export const AppointmentsScreen: React.FC = () => {
  const {
    appointments,
    activeTab,
    setActiveTab,
    setScreen,
    queueList,
  } = useApp();

  const filteredAppointments = appointments.filter((a) => a.status === activeTab);

  return (
    <div className="min-h-full pb-6 pt-safe pt-4 px-5 flex flex-col bg-white text-slate-900 select-none">
      {/* Header */}
      <h1 className="text-2xl font-black tracking-tight text-slate-950 mb-4">
        My Appointments
      </h1>

      {/* Segmented Tab Bar */}
      <div className="flex items-center p-1 bg-slate-100/90 rounded-2xl mb-5">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            activeTab === 'upcoming'
              ? 'bg-slate-950 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Upcoming
        </button>
        <button
          onClick={() => setActiveTab('past')}
          className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            activeTab === 'past'
              ? 'bg-slate-950 text-white shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Past
        </button>
      </div>

      {/* Appointment Card */}
      {filteredAppointments.length > 0 ? (
        <div className="space-y-4 mb-6">
          {filteredAppointments.map((apt: Appointment) => (
            <div
              key={apt.id}
              onClick={() => setScreen('queue')}
              className="bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:border-slate-300 transition-all cursor-pointer"
            >
              {/* Top Row: Date Badge + Barber info + Chevron */}
              <div className="flex items-center gap-3.5 pb-3 border-b border-slate-100">
                {/* Date Box */}
                <div className="bg-slate-50 border border-slate-100 rounded-2xl px-3 py-2 flex flex-col items-center justify-center min-w-[54px] shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    {apt.dayAbbr}
                  </span>
                  <span className="text-lg font-black text-slate-900 leading-tight">
                    {apt.dayNumber}
                  </span>
                  <span className="text-[10px] font-medium text-slate-400">
                    {apt.monthAbbr}
                  </span>
                </div>

                {/* Barber Info */}
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="w-11 h-11 rounded-full overflow-hidden border border-slate-100 shrink-0 bg-slate-100">
                    <img
                      src={apt.barberAvatar}
                      alt={apt.barberName}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {apt.barberName}
                    </h3>
                    <p className="text-xs text-slate-400 truncate">
                      {apt.barberRole}
                    </p>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-slate-800 mt-0.5">
                      <span className="text-amber-400">★</span>
                      <span>{apt.barberRating}</span>
                    </div>
                  </div>
                </div>

                {/* Chevron */}
                <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
              </div>

              {/* Bottom Row: Time + Queue Status */}
              <div className="flex items-center justify-between pt-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-slate-600">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>{apt.timeSlot}</span>
                </div>

                <div className="flex items-center gap-1.5 font-bold text-slate-900">
                  <Users className="w-3.5 h-3.5 text-slate-400" />
                  <span>#{apt.queuePosition} in queue</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 text-center bg-slate-50 rounded-3xl border border-slate-100 mb-6">
          <p className="text-sm font-semibold text-slate-500">
            No {activeTab} appointments found.
          </p>
        </div>
      )}

      {/* Queue Status Section */}
      <section className="mb-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
            Queue status
          </h2>
          <button
            onClick={() => setScreen('queue')}
            className="text-xs font-bold text-slate-900 hover:text-slate-600 flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>Live view</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Queue Items List */}
        <div className="bg-white rounded-3xl p-3 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-1.5">
          {queueList.map((item) => {
            const isUserItem = item.isUser;
            return (
              <div
                key={item.id}
                className={`flex items-center justify-between py-2 px-3 rounded-2xl transition-all ${
                  isUserItem
                    ? 'bg-amber-50/80 border border-amber-200/70 text-amber-900 font-bold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`text-xs font-extrabold min-w-[24px] ${
                      isUserItem ? 'text-amber-800' : 'text-slate-400'
                    }`}
                  >
                    {item.number}
                  </span>

                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        item.status === 'In service'
                          ? 'bg-emerald-500'
                          : isUserItem
                          ? 'bg-amber-500 ring-2 ring-amber-300'
                          : 'bg-slate-300'
                      }`}
                    />
                    <span
                      className={`text-xs ${
                        isUserItem
                          ? 'font-extrabold text-amber-950'
                          : item.status === 'In service'
                          ? 'font-bold text-slate-900'
                          : 'font-medium text-slate-600'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>

                <span
                  className={`text-xs tabular-nums ${
                    isUserItem ? 'font-bold text-amber-900' : 'text-slate-400'
                  }`}
                >
                  {item.time}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
