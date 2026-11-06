import React from 'react';
import { ArrowLeft, Check, Star, Calendar, Clock, Users, Shield, Hourglass } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const ConfirmationScreen: React.FC = () => {
  const { setScreen, latestConfirmedAppointment } = useApp();

  const appointment = latestConfirmedAppointment;
  const isPending = appointment?.approvalStatus === 'pending';

  return (
    <div className="min-h-full pb-10 pt-8 px-6 flex flex-col justify-between bg-white text-slate-900 select-none">
      {/* Top Navigation */}
      <div>
        <div className="flex items-center justify-between py-2 mb-4">
          <button
            onClick={() => setScreen('home')}
            className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        </div>

        {/* Status Badge & Hero Header */}
        <div className="flex flex-col items-center text-center mt-2 mb-6">
          {isPending ? (
            <div className="w-20 h-20 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 mb-5 shadow-sm animate-in fade-in zoom-in duration-300 ring-4 ring-amber-50">
              <Hourglass className="w-9 h-9 stroke-[2.2] animate-pulse" />
            </div>
          ) : (
            <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-5 shadow-sm animate-in fade-in zoom-in duration-300 ring-4 ring-emerald-50">
              <Check className="w-10 h-10 stroke-[2.5]" />
            </div>
          )}

          <h1 className="text-2xl font-black tracking-tight text-slate-950">
            {isPending ? 'Appointment Requested!' : 'Appointment Confirmed!'}
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 max-w-[280px] leading-relaxed">
            {isPending
              ? "Your request was submitted to your barber. Once accepted, your place in the queue will be secured."
              : "You're all set. Your place in the queue will be ready on the selected day."}
          </p>
        </div>

        {/* Appointment Summary Card */}
        {appointment && (
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.04)] space-y-4">
            {/* Status indicator ribbon */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 border border-slate-200">
                  <img
                    src={appointment.barberAvatar}
                    alt={appointment.barberName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    {appointment.barberName}
                  </h3>
                  <p className="text-xs font-medium text-slate-400">
                    {appointment.barberRole}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <div className="flex items-center gap-1 text-xs font-bold text-slate-800">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{appointment.barberRating}</span>
                </div>
                <span
                  className={`inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full mt-1 ${
                    isPending
                      ? 'bg-amber-100 text-amber-900'
                      : 'bg-emerald-100 text-emerald-900'
                  }`}
                >
                  {isPending ? 'Awaiting Barber' : 'Confirmed'}
                </span>
              </div>
            </div>

            {/* Date Row */}
            <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold text-slate-700">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{appointment.dateString}</span>
            </div>

            {/* Time Row */}
            <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold text-slate-700">
              <Clock className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{appointment.timeSlot}</span>
            </div>

            {/* Queue Sub-card */}
            <div
              className={`rounded-2xl p-3.5 flex items-center gap-3 border ${
                isPending
                  ? 'bg-amber-50/70 border-amber-200/60'
                  : 'bg-slate-50 border-slate-100/80'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isPending
                    ? 'bg-amber-200/70 text-amber-900'
                    : 'bg-slate-200/70 text-slate-600'
                }`}
              >
                {isPending ? (
                  <Hourglass className="w-4 h-4" />
                ) : (
                  <Users className="w-4 h-4" />
                )}
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                  {isPending
                    ? 'Queue place will be assigned upon acceptance'
                    : `You're #${appointment.queuePosition} in the queue`}
                </h4>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {isPending
                    ? 'You will receive a notification as soon as Yassine approves.'
                    : "We'll notify you when it's your turn."}
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="mt-6 mb-3 space-y-2.5">
        <button
          onClick={() => setScreen('appointments')}
          className="w-full py-4 px-6 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] text-white font-bold text-sm rounded-2xl shadow-xl shadow-slate-900/10 transition-all flex items-center justify-center cursor-pointer"
        >
          View My Appointments
        </button>

        {isPending && (
          <button
            onClick={() => setScreen('admin')}
            className="w-full py-3 px-4 bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-950 font-bold text-xs rounded-2xl transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5 text-amber-600" />
            <span>Switch to Barber Admin to Accept</span>
          </button>
        )}
      </div>
    </div>
  );
};
