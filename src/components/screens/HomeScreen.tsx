import React from 'react';
import { motion } from 'motion/react';
import { Star, Info, Battery, Wifi } from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { BARBERS, TIME_SLOTS } from '../../data/mockData.ts';
import { Barber } from '../../types/index.ts';
import { SelectDayPicker } from '../common/SelectDayPicker.tsx';

export const HomeScreen: React.FC = () => {
  const {
    user,
    setScreen,
    selectedBarber,
    setSelectedBarber,
    selectedTimeSlot,
    setSelectedTimeSlot,
    bookCurrentAppointment,
    setInfoBarberModal,
  } = useApp();

  return (
    <div className="min-h-full pb-6 pt-3 px-5 flex flex-col justify-between bg-white text-slate-900 select-none">
      {/* Top Mobile Status Indicator */}
      <div className="flex items-center justify-between text-xs font-semibold text-slate-900 pt-1 pb-3">
        <span>9:41</span>
        <div className="flex items-center gap-1.5 text-slate-900">
          <Wifi className="w-3.5 h-3.5" />
          <Battery className="w-4 h-4 fill-slate-900" />
        </div>
      </div>

      {/* Greeting Header */}
      <header className="flex items-center justify-between mt-1 mb-6">
        <div>
          <span className="text-xs font-semibold text-slate-400 tracking-tight block">
            Good morning,
          </span>
          <h1 className="text-2xl font-black tracking-tight text-slate-950 mt-0.5">
            {user.name}
          </h1>
        </div>

        {/* Profile Avatar Trigger */}
        <button
          onClick={() => setScreen('profile')}
          className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-slate-100 hover:border-slate-300 transition-all focus:outline-none cursor-pointer"
          aria-label="View user profile"
        >
          <img
            src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=120&h=120"
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </button>
      </header>

      {/* Section 1: Choose Your Barber */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
            Choose your barber
          </h2>
          <span className="text-[11px] font-medium text-slate-400">
            Tap to select or view info
          </span>
        </div>

        {/* Barbers Carousel/Grid */}
        <div className="grid grid-cols-3 gap-2.5">
          {BARBERS.map((barber: Barber) => {
            const isSelected = selectedBarber.id === barber.id;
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
                {/* Info Button */}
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

                {/* Barber Avatar */}
                <div className="w-13 h-13 rounded-full overflow-hidden my-1 border border-slate-100 bg-slate-100 shadow-inner">
                  <img
                    src={barber.avatar}
                    alt={barber.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>

                {/* Barber Details */}
                <h3 className="text-xs font-bold text-slate-900 mt-1 truncate w-full">
                  {barber.name}
                </h3>
                <p className="text-[10px] font-medium text-slate-400 mt-0.5 truncate w-full">
                  {barber.role}
                </p>

                {/* Rating */}
                <div className="flex items-center gap-1 mt-1 text-[11px] font-bold text-slate-800">
                  <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  <span>{barber.rating}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Select A Day (Interactive & Expandable with animations) */}
      <SelectDayPicker />

      {/* Section 3: Available Time Slots */}
      <section className="mb-6">
        <h2 className="text-base font-extrabold text-slate-900 tracking-tight mb-3">
          Available time slots
        </h2>

        <div className="grid grid-cols-4 gap-2.5">
          {TIME_SLOTS.map((slot) => {
            const isSelected = selectedTimeSlot === slot.time;
            return (
              <button
                key={slot.time}
                type="button"
                onClick={() => setSelectedTimeSlot(slot.time)}
                className="relative py-3 text-xs font-bold rounded-2xl transition-all cursor-pointer flex items-center justify-center select-none"
              >
                {isSelected && (
                  <motion.div
                    layoutId="activeTimePill"
                    className="absolute inset-0 bg-slate-950 rounded-2xl shadow-sm ring-1 ring-slate-950"
                    transition={{
                      type: 'spring',
                      stiffness: 450,
                      damping: 32,
                    }}
                  />
                )}
                {!isSelected && (
                  <div className="absolute inset-0 bg-white border border-slate-100 hover:border-slate-300 rounded-2xl shadow-[0_2px_6px_rgba(0,0,0,0.02)] transition-colors" />
                )}
                <span
                  className={`relative z-10 transition-colors duration-200 ${
                    isSelected ? 'text-white font-extrabold' : 'text-slate-800'
                  }`}
                >
                  {slot.time}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Primary Action Button */}
      <div className="mt-2">
        <button
          type="button"
          onClick={bookCurrentAppointment}
          className="w-full py-4 px-6 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] text-white font-bold text-sm rounded-2xl shadow-xl shadow-slate-900/10 transition-all flex items-center justify-center cursor-pointer"
        >
          Book Appointment
        </button>
      </div>
    </div>
  );
};
