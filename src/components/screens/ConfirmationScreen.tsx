import React from 'react';
import { ArrowLeft, Check, Star, Calendar, Scissors, Users, ArrowRight, ShoppingBag } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';

export const ConfirmationScreen: React.FC = () => {
  const { setScreen, latestConfirmedAppointment, setActiveAppointmentId } = useApp();

  const appointment = latestConfirmedAppointment;
  const supplements = appointment?.productSupplements || [];
  const totalPrice = appointment?.totalPrice ?? appointment?.serviceSnapshot.price ?? 0;

  return (
    <div className="min-h-full pb-10 pt-8 px-6 flex flex-col justify-between bg-white text-slate-900 select-none">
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

        {/* Confirmed Badge & Hero Header */}
        <div className="flex flex-col items-center text-center mt-2 mb-6">
          <div className="w-20 h-20 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 mb-5 shadow-sm ring-4 ring-emerald-50">
            <Check className="w-10 h-10 stroke-[2.5]" />
          </div>

          <h1 className="text-2xl font-black tracking-tight text-slate-950">
            Booking Confirmed!
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-slate-500 max-w-[290px] leading-relaxed">
            Your daily spot is confirmed immediately. Monitor your queue ticket and check in when you arrive at the barbershop.
          </p>
        </div>

        {appointment && (
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-[0_4px_20px_rgba(0,0,0,0.04)] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                  {appointment.barber?.avatar ? (
                    <img
                      src={appointment.barber.avatar}
                      alt={appointment.barber.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="w-full h-full flex items-center justify-center font-black text-slate-700">
                      B
                    </span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-slate-900 truncate">
                    {appointment.barber?.name || 'Your Barber'}
                  </h3>
                  <p className="text-xs font-medium text-slate-400 truncate">
                    {appointment.barber?.role || 'Barber'} · Chair {appointment.barber?.chairNumber ?? 1}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                {appointment.barber?.rating && (
                  <div className="flex items-center justify-end gap-1 text-xs font-bold text-slate-800">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{appointment.barber.rating}</span>
                  </div>
                )}
                <span className="inline-block text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full mt-1 bg-emerald-100 text-emerald-900">
                  Confirmed
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs sm:text-sm font-semibold text-slate-700">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
              <span>{appointment.dateString}</span>
            </div>

            <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-slate-700">
              <div className="flex items-center gap-3 min-w-0">
                <Scissors className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">
                  {appointment.serviceSnapshot.name} ({appointment.serviceSnapshot.durationMinutes} min)
                </span>
              </div>
              <span className="font-black text-slate-950 shrink-0">
                ${appointment.serviceSnapshot.price}
              </span>
            </div>

            {supplements.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <ShoppingBag className="w-3.5 h-3.5 text-amber-500" />
                  <span>Product Supplements</span>
                </div>
                {supplements.map((sup) => (
                  <div
                    key={sup.productId}
                    className="flex items-center justify-between text-xs text-slate-600 pl-5"
                  >
                    <span className="truncate">{sup.name}</span>
                    <span className="font-bold text-slate-900 shrink-0">+${sup.price}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between text-xs font-black text-slate-950 pt-1.5 border-t border-slate-100">
                  <span>Total Price</span>
                  <span>${totalPrice}</span>
                </div>
              </div>
            )}

            {/* Queue Ticket Sub-card */}
            <div className="rounded-2xl p-4 flex items-center gap-3.5 border bg-slate-950 text-white border-slate-900">
              <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-black text-base">
                #{appointment.queueNumber}
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs sm:text-sm font-bold text-white flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-amber-400" />
                  <span>Queue Ticket #{appointment.queueNumber}</span>
                </h4>
                <p className="text-[11px] text-slate-300 mt-0.5 leading-snug">
                  Status: <span className="text-white font-semibold">Waiting · Not checked in yet</span>.
                  Your barber will notify you when it's almost your turn.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="mt-6 mb-3 space-y-2.5">
        {appointment && (
          <button
            onClick={() => {
              setActiveAppointmentId(appointment.id);
              setScreen('queue');
            }}
            className="w-full py-4 px-6 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] text-white font-bold text-sm rounded-2xl shadow-xl shadow-slate-900/10 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Track Live Queue</span>
            <ArrowRight className="w-4 h-4 text-amber-400" />
          </button>
        )}

        <button
          onClick={() => setScreen('appointments')}
          className="w-full py-3.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-xs sm:text-sm rounded-2xl transition-all flex items-center justify-center cursor-pointer"
        >
          View My Appointments
        </button>
      </div>
    </div>
  );
};
