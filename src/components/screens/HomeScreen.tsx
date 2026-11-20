import React from 'react';
import { motion } from 'motion/react';
import { Star, Info, Scissors, Clock, Users, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { Barber, ServiceOption } from '../../types/index.ts';
import { SelectDayPicker } from '../common/SelectDayPicker.tsx';

export const HomeScreen: React.FC = () => {
  const {
    user,
    setScreen,
    barbers,
    isLoadingBarbers,
    selectedBarber,
    setSelectedBarber,
    selectedService,
    setSelectedService,
    selectedDay,
    availabilityMap,
    bookCurrentAppointment,
    isBooking,
    setInfoBarberModal,
  } = useApp();

  const dayAvailability = availabilityMap[selectedDay.dateKey];
  const isDayUnavailable = dayAvailability ? !dayAvailability.isAvailable : false;
  const services = selectedBarber?.services || [];

  return (
    <div className="min-h-full pb-6 pt-8 px-5 flex flex-col justify-between bg-white text-slate-900 select-none">
      <div>
        {/* Greeting Header */}
        <header className="flex items-center justify-between mt-1 mb-6">
          <div>
            <span className="text-xs font-semibold text-slate-400 tracking-tight block">
              Daily Queue Booking,
            </span>
            <h1 className="text-2xl font-black tracking-tight text-slate-950 mt-0.5">
              {user ? `Hi, ${user.name}` : 'Welcome to Barberly'}
            </h1>
          </div>

          <button
            onClick={() => setScreen(user ? 'profile' : 'auth')}
            className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-slate-200 hover:border-slate-400 transition-all focus:outline-none cursor-pointer flex items-center justify-center bg-slate-950 text-white font-bold shrink-0"
            aria-label="View user profile"
          >
            {user?.avatarImage ? (
              <img
                src={user.avatarImage}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-base font-black text-white">
                {user?.avatarInitial || 'B'}
              </span>
            )}
          </button>
        </header>

        {/* Section 1: Choose Your Barber */}
        <section className="mb-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              Choose your barber
            </h2>
            <span className="text-[11px] font-medium text-slate-400">
              Tap to select or view info
            </span>
          </div>

          {isLoadingBarbers && barbers.length === 0 ? (
            <div className="grid grid-cols-3 gap-2.5">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="h-32 rounded-2xl bg-slate-100 animate-pulse border border-slate-100"
                />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2.5">
              {barbers.map((barber: Barber) => {
                const isSelected = selectedBarber?.id === barber.id;
                return (
                  <div
                    key={barber.id}
                    onClick={() => setSelectedBarber(barber)}
                    className={`relative flex flex-col items-center text-center p-3 rounded-2xl cursor-pointer transition-all duration-200 ${
                      isSelected
                        ? 'border-2 border-slate-950 bg-white shadow-sm ring-1 ring-slate-950/10'
                        : 'border border-slate-100 bg-white hover:border-slate-200 shadow-[0_2px_8px_rgba(0,0,0,0.03)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInfoBarberModal(barber);
                      }}
                      className="absolute top-2 right-2 text-slate-400 hover:text-slate-800 transition-colors p-1"
                      aria-label={`View info for ${barber.name}`}
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>

                    <div className="w-13 h-13 rounded-full overflow-hidden my-1 border border-slate-100 bg-slate-100 shadow-inner">
                      <img
                        src={barber.avatar}
                        alt={barber.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <h3 className="text-xs font-bold text-slate-900 mt-1 truncate w-full">
                      {barber.name}
                    </h3>
                    <p className="text-[10px] font-medium text-slate-400 mt-0.5 truncate w-full">
                      {barber.role}
                    </p>

                    <div className="flex items-center gap-1 mt-1 text-[11px] font-bold text-slate-800">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      <span>{barber.rating}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Section 2: Select A Day (Daily Capacity Mode - No Time Slots) */}
        <SelectDayPicker />

        {/* Daily Capacity Status Banner */}
        {dayAvailability && (
          <div className="mb-5 bg-slate-50 border border-slate-100 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-600 font-semibold">
              <Users className="w-4 h-4 text-slate-400 shrink-0" />
              <span>
                {dayAvailability.isOffDay
                  ? `${selectedBarber?.name || 'Barber'} is closed on ${dayAvailability.dayOfWeek}`
                  : dayAvailability.isFull
                  ? 'Daily queue capacity is full'
                  : `${dayAvailability.bookedCount}/${dayAvailability.maxCapacity} spots booked`}
              </span>
            </div>
            <span
              className={`font-extrabold text-[11px] px-2 py-0.5 rounded-full ${
                dayAvailability.isAvailable
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-red-100 text-red-700'
              }`}
            >
              {dayAvailability.isAvailable
                ? `${dayAvailability.remainingSpots} left`
                : dayAvailability.isOffDay
                ? 'Closed'
                : 'Full'}
            </span>
          </div>
        )}

        {/* Section 3: Choose Service (Replaces Time Slots) */}
        <section className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
              Choose a service
            </h2>
            <span className="text-[11px] font-medium text-slate-400">
              Instant queue ticket
            </span>
          </div>

          <div className="space-y-2.5">
            {services.map((svc: ServiceOption) => {
              const isSelected = selectedService?.id === svc.id;
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => setSelectedService(svc)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? 'bg-slate-950 border-slate-950 text-white shadow-md shadow-slate-950/15'
                      : 'bg-white border-slate-100 hover:border-slate-300 text-slate-900 shadow-[0_2px_6px_rgba(0,0,0,0.02)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Scissors className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold truncate">{svc.name}</h3>
                      <div
                        className={`flex items-center gap-2 text-[11px] mt-0.5 ${
                          isSelected ? 'text-slate-300' : 'text-slate-400'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {svc.durationMinutes} min
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`text-sm font-black tabular-nums ${
                        isSelected ? 'text-amber-400' : 'text-slate-900'
                      }`}
                    >
                      ${svc.price}
                    </span>
                    {isSelected && (
                      <motion.span
                        initial={{ scale: 0.7, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="w-5 h-5 rounded-full bg-white/15 flex items-center justify-center"
                      >
                        <Check className="w-3 h-3 text-white stroke-[3]" />
                      </motion.span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Primary Action Button */}
      <div className="mt-2 mb-3">
        <button
          type="button"
          disabled={isBooking || isDayUnavailable || !selectedService}
          onClick={() => void bookCurrentAppointment()}
          className="w-full py-4 px-6 bg-slate-950 hover:bg-slate-900 disabled:bg-slate-300 disabled:cursor-not-allowed active:scale-[0.98] text-white font-bold text-sm rounded-2xl shadow-xl shadow-slate-900/10 transition-all flex items-center justify-center cursor-pointer"
        >
          {isBooking
            ? 'Booking your queue ticket...'
            : isDayUnavailable
            ? 'Day Unavailable — Pick Another Day'
            : `Confirm Daily Booking${selectedService ? ` · $${selectedService.price}` : ''}`}
        </button>
      </div>
    </div>
  );
};
