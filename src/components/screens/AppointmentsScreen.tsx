import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronRight,
  Users,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Bell,
  Scissors,
  MapPinCheck,
  ShoppingBag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { Appointment } from '../../types/index.ts';

export const AppointmentsScreen: React.FC = () => {
  const {
    appointments,
    activeTab,
    setActiveTab,
    setScreen,
    setActiveAppointmentId,
    checkInAppointment,
    cancelAppointment,
    clientLiveQueue,
  } = useApp();

  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const filteredAppointments = appointments.filter((a) =>
    activeTab === 'upcoming'
      ? a.bookingStatus === 'confirmed'
      : a.bookingStatus !== 'confirmed'
  );

  const queueStatusLabel = (status: Appointment['queueStatus']) => {
    switch (status) {
      case 'in_service':
        return { text: 'In Chair', cls: 'bg-emerald-100 text-emerald-900' };
      case 'notified':
        return { text: 'Notified', cls: 'bg-emerald-100 text-emerald-800' };
      case 'completed':
        return { text: 'Completed', cls: 'bg-slate-100 text-slate-700' };
      case 'skipped':
        return { text: 'Skipped / No-show', cls: 'bg-amber-100 text-amber-900' };
      case 'cancelled':
        return { text: 'Cancelled', cls: 'bg-red-100 text-red-800' };
      default:
        return { text: 'Waiting', cls: 'bg-slate-100 text-slate-700' };
    }
  };

  return (
    <div className="min-h-full pb-8 pt-8 px-4 sm:px-5 flex flex-col bg-white text-slate-900 select-none">
      {/* Segmented Tab Bar */}
      <div className="relative flex items-center p-1 bg-slate-100/90 rounded-2xl mb-5 shrink-0 h-11 overflow-hidden select-none">
        <motion.div
          className="absolute top-1 bottom-1 rounded-xl bg-slate-950 shadow-xs pointer-events-none"
          initial={false}
          animate={{
            left: activeTab === 'upcoming' ? '4px' : 'calc(50% + 2px)',
            width: 'calc(50% - 6px)',
          }}
          transition={{ type: 'spring', stiffness: 500, damping: 38, mass: 0.8 }}
        />
        <button
          type="button"
          onClick={() => setActiveTab('upcoming')}
          className={`relative z-10 flex-1 h-full text-xs font-bold rounded-xl transition-colors flex items-center justify-center cursor-pointer select-none ${
            activeTab === 'upcoming' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Upcoming
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('past')}
          className={`relative z-10 flex-1 h-full text-xs font-bold rounded-xl transition-colors flex items-center justify-center cursor-pointer select-none ${
            activeTab === 'past' ? 'text-white' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Past
        </button>
      </div>

      {filteredAppointments.length > 0 ? (
        <div className="space-y-4 mb-6">
          {filteredAppointments.map((apt: Appointment) => {
            const isConfirmed = apt.bookingStatus === 'confirmed';
            const qBadge = queueStatusLabel(apt.queueStatus);

            return (
              <div
                key={apt.id}
                onClick={() => {
                  if (isConfirmed) {
                    setActiveAppointmentId(apt.id);
                    setScreen('queue');
                  }
                }}
                className={`bg-white rounded-3xl p-4 border transition-all ${
                  isConfirmed
                    ? apt.queueStatus === 'notified'
                      ? 'border-emerald-300 shadow-[0_2px_14px_rgba(16,185,129,0.12)] cursor-pointer'
                      : 'border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:border-slate-300 cursor-pointer'
                    : 'border-slate-100 opacity-80'
                }`}
              >
                {/* Top Row: Date Box + Barber + Chevron */}
                <div className="flex items-center gap-3.5 pb-3 border-b border-slate-100">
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

                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-11 h-11 rounded-full overflow-hidden border border-slate-100 shrink-0 bg-slate-100">
                      {apt.barber?.avatar ? (
                        <img
                          src={apt.barber.avatar}
                          alt={apt.barber.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="w-full h-full flex items-center justify-center font-black text-slate-600">
                          B
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {apt.barber?.name || 'Barber'}
                        </h3>
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${qBadge.cls}`}>
                          {qBadge.text}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate flex items-center gap-1 mt-0.5">
                        <Scissors className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>
                          {apt.serviceSnapshot.name} · $
                          {apt.totalPrice ?? apt.serviceSnapshot.price}
                        </span>
                      </p>
                      {apt.productSupplements && apt.productSupplements.length > 0 && (
                        <div className="flex items-center gap-1 flex-wrap mt-1">
                          {apt.productSupplements.map((sup) => (
                            <span
                              key={sup.productId}
                              className="inline-flex items-center gap-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70"
                            >
                              <ShoppingBag className="w-2.5 h-2.5" />
                              {sup.name} (+${sup.price})
                            </span>
                          ))}
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-[10px] font-bold mt-1">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            apt.checkInStatus === 'checked_in'
                              ? 'text-emerald-700'
                              : 'text-slate-400'
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          {apt.checkInStatus === 'checked_in' ? 'Checked In' : 'Not Checked In'}
                        </span>
                        {apt.notifiedAt && (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <Bell className="w-3 h-3" />
                            Called
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isConfirmed && <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />}
                </div>

                {/* Notified Alert Pill inside card */}
                {isConfirmed && apt.queueStatus === 'notified' && (
                  <div className="mt-2.5 bg-emerald-50 border border-emerald-200 text-emerald-900 text-[11px] font-bold px-3 py-2 rounded-2xl flex items-center gap-2">
                    <Bell className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>It's almost your turn! Please head to the barbershop.</span>
                  </div>
                )}

                {/* Bottom Actions Row */}
                <div className="flex items-center justify-between pt-3 text-xs gap-2">
                  <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>Ticket #{apt.queueNumber}</span>
                  </div>

                  {isConfirmed && (
                    <div
                      className="flex items-center gap-1.5"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {apt.checkInStatus === 'not_checked_in' && (
                        <button
                          type="button"
                          onClick={() => void checkInAppointment(apt.id)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <MapPinCheck className="w-3 h-3 text-amber-400" />
                          <span>Check In</span>
                        </button>
                      )}

                      {confirmCancelId === apt.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              void cancelAppointment(apt.id);
                              setConfirmCancelId(null);
                            }}
                            className="px-2.5 py-1.5 rounded-xl bg-red-600 text-white text-[11px] font-bold cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="px-2 py-1.5 rounded-xl bg-slate-100 text-slate-600 text-[11px] font-bold cursor-pointer"
                          >
                            Keep
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(apt.id)}
                          className="px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <XCircle className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="p-8 text-center bg-slate-50 rounded-3xl border border-slate-100 mb-6">
          <p className="text-sm font-semibold text-slate-500">
            No {activeTab} appointments found.
          </p>
        </div>
      )}

      {/* Live Queue Snapshot */}
      {clientLiveQueue && (
        <section className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              Queue status ({clientLiveQueue.barber.name})
            </h2>
            <button
              onClick={() => setScreen('queue')}
              className="text-xs font-bold text-slate-900 hover:text-slate-600 flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>Live view</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white rounded-3xl p-3 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-1.5">
            {clientLiveQueue.entries.slice(0, 6).map((item) => {
              const isUserItem = item.isCurrentUser;
              return (
                <div
                  key={item.appointmentId}
                  className={`flex items-center justify-between py-2 px-3 rounded-2xl transition-all ${
                    isUserItem
                      ? 'bg-amber-50/80 border border-amber-200/70 text-amber-900 font-bold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs font-extrabold min-w-[26px] ${
                        isUserItem ? 'text-amber-800' : 'text-slate-400'
                      }`}
                    >
                      #{item.queueNumber}
                    </span>

                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          item.status === 'in_service'
                            ? 'bg-emerald-500'
                            : item.status === 'notified'
                            ? 'bg-emerald-400'
                            : isUserItem
                            ? 'bg-amber-500 ring-2 ring-amber-300'
                            : 'bg-slate-300'
                        }`}
                      />
                      <span
                        className={`text-xs ${
                          isUserItem
                            ? 'font-extrabold text-amber-950'
                            : item.status === 'in_service'
                            ? 'font-bold text-slate-900'
                            : 'font-medium text-slate-600'
                        }`}
                      >
                        {item.label}
                      </span>
                    </div>
                  </div>

                  <span className="text-[11px] font-bold text-slate-400 capitalize">
                    {item.status.replace('_', ' ')}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
