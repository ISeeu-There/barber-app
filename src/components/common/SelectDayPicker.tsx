import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, useMotionValue, animate } from 'motion/react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Check,
  MoveHorizontal,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { DayOption } from '../../types/index.ts';
import {
  generateUpcomingDays,
  generateMonthGrid,
  formatMonthYear,
  getTodayDate,
  createDayOption,
} from '../../utils/dateUtils.ts';

export const SelectDayPicker: React.FC = () => {
  const { selectedDay, setSelectedDay, workingDays, selectedBarber, setNotificationToast } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const today = getTodayDate();

  // Calendar month/year navigation state
  const [currentYear, setCurrentYear] = useState<number>(today.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(today.getMonth());
  const [monthDirection, setMonthDirection] = useState<'left' | 'right'>('right');

  // Generate 45 upcoming days from today for smooth drag browsing
  const [allUpcomingDays] = useState<DayOption[]>(() => generateUpcomingDays(today, 45));

  const containerRef = useRef<HTMLDivElement>(null);
  const dragTrackRef = useRef<HTMLDivElement>(null);

  // Drag position control with Motion value
  const x = useMotionValue(0);
  const [maxDragLeft, setMaxDragLeft] = useState(-1800);

  // Measure track width and container width to set precise drag constraints
  useEffect(() => {
    const updateConstraints = () => {
      if (containerRef.current && dragTrackRef.current) {
        const containerWidth = containerRef.current.offsetWidth;
        const trackWidth = dragTrackRef.current.scrollWidth;
        const maxScroll = Math.max(0, trackWidth - containerWidth + 24);
        setMaxDragLeft(-maxScroll);
      }
    };

    updateConstraints();
    window.addEventListener('resize', updateConstraints);
    return () => window.removeEventListener('resize', updateConstraints);
  }, [allUpcomingDays, isOpen]);

  // Center selected day in the drag track smoothly
  const scrollToDayIndex = (index: number) => {
    if (!containerRef.current) return;
    const itemWidth = 58; // min-w 52 + gap 6
    const containerWidth = containerRef.current.offsetWidth;
    const targetOffset = -(index * itemWidth - containerWidth / 2 + itemWidth / 2);
    // Clamp within drag constraints
    const clampedOffset = Math.min(0, Math.max(maxDragLeft, targetOffset));
    animate(x, clampedOffset, {
      type: 'spring',
      stiffness: 350,
      damping: 30,
    });
  };

  const handleSelectDay = (day: DayOption, index: number) => {
    const dayConfig = workingDays.find((w) => w.dayKey === day.dayOfWeek);
    if (dayConfig && !dayConfig.enabled) {
      setNotificationToast(
        `${selectedBarber.name} is off on ${dayConfig.name}s. Please pick an active working day.`
      );
      return;
    }
    setSelectedDay(day);
    scrollToDayIndex(index);
  };

  const handleQuickSelect = (offsetDays: number) => {
    const target = new Date(today);
    target.setDate(target.getDate() + offsetDays);
    const dayOpt = createDayOption(target, true);
    setSelectedDay(dayOpt);
    setCurrentYear(target.getFullYear());
    setCurrentMonth(target.getMonth());

    const targetIndex = allUpcomingDays.findIndex(
      (d) => d.dayNumber === dayOpt.dayNumber && d.month === dayOpt.month
    );
    if (targetIndex !== -1) {
      scrollToDayIndex(targetIndex);
    }
  };

  const handlePrevMonth = () => {
    if (currentYear === today.getFullYear() && currentMonth <= today.getMonth()) {
      return;
    }
    setMonthDirection('left');
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    setMonthDirection('right');
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const isPrevMonthDisabled =
    currentYear === today.getFullYear() && currentMonth <= today.getMonth();

  // Check if a day option matches the selected day
  const isSelected = (day: DayOption) => {
    return (
      day.dayNumber === selectedDay.dayNumber &&
      day.month === selectedDay.month
    );
  };

  // Calendar cells for current viewed month
  const calendarCells = generateMonthGrid(currentYear, currentMonth, today);

  const monthVariants = {
    enter: (direction: 'left' | 'right') => ({
      x: direction === 'right' ? 40 : -40,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
      transition: {
        x: { type: 'spring' as const, stiffness: 360, damping: 26 },
        opacity: { duration: 0.2 },
      },
    },
    exit: (direction: 'left' | 'right') => ({
      x: direction === 'right' ? -40 : 40,
      opacity: 0,
      transition: { duration: 0.15 },
    }),
  };

  return (
    <div className="mb-6">
      {/* Header Row */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
            Select a day
          </h2>
          <span className="text-[11px] font-semibold text-slate-400">
            · {selectedDay.month} {selectedDay.dayNumber}
          </span>
        </div>

        {/* Drag Hint + Calendar Toggle Button */}
        <div className="flex items-center gap-2">
          {!isOpen && (
            <span className="text-[10px] font-bold text-slate-400 hidden sm:flex items-center gap-1">
              <MoveHorizontal className="w-3 h-3" />
              <span>Drag to swap</span>
            </span>
          )}

          <motion.button
            type="button"
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(!isOpen)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              isOpen
                ? 'bg-slate-950 text-white shadow-sm ring-2 ring-slate-950/20'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
            aria-expanded={isOpen}
            aria-label="Toggle calendar view"
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>{isOpen ? 'Close' : 'Calendar'}</span>
          </motion.button>
        </div>
      </div>

      {/* Mode 1: Pure Gesture Drag Track for Days (NO BUTTONS - Drag & Swipe to Swap) */}
      {!isOpen && (
        <div
          ref={containerRef}
          className="relative overflow-hidden py-1.5 select-none"
        >
          {/* Subtle edge fade gradient indicators */}
          <div className="absolute left-0 top-0 bottom-0 w-3 bg-gradient-to-r from-white to-transparent pointer-events-none z-20" />
          <div className="absolute right-0 top-0 bottom-0 w-4 bg-gradient-to-l from-white to-transparent pointer-events-none z-20" />

          {/* Draggable Days Track with Physics & Momentum */}
          <motion.div
            ref={dragTrackRef}
            drag="x"
            style={{ x }}
            dragConstraints={{ right: 0, left: maxDragLeft }}
            dragElastic={0.15}
            dragTransition={{ power: 0.25, timeConstant: 220 }}
            className="flex items-center gap-1.5 cursor-grab active:cursor-grabbing touch-pan-x"
          >
            {allUpcomingDays.map((day, idx) => {
              const active = isSelected(day);
              const isToday =
                day.dayNumber === today.getDate() &&
                day.month === today.toLocaleDateString('en-US', { month: 'short' });

              const dayConfig = workingDays.find((w) => w.dayKey === day.dayOfWeek);
              const isOffDay = dayConfig ? !dayConfig.enabled : false;

              return (
                <motion.div
                  key={`${day.dayOfWeek}-${day.dayNumber}-${day.month}`}
                  whileTap={isOffDay ? {} : { scale: 0.93 }}
                  onClick={() => handleSelectDay(day, idx)}
                  className={`relative min-w-[52px] h-[60px] rounded-2xl flex flex-col items-center justify-center transition-all shrink-0 select-none ${
                    isOffDay
                      ? 'opacity-40 cursor-not-allowed bg-slate-100/80 border border-dashed border-slate-200'
                      : 'cursor-pointer'
                  }`}
                >
                  {/* Fluid Shared Layout Spring Pill when day is swapped */}
                  {active && !isOffDay && (
                    <motion.div
                      layoutId="activeDayPill"
                      className="absolute inset-0 bg-slate-950 rounded-2xl shadow-md shadow-slate-950/20 ring-1 ring-slate-950"
                      transition={{
                        type: 'spring',
                        stiffness: 450,
                        damping: 32,
                      }}
                    />
                  )}

                  {/* Non-active background border */}
                  {!active && !isOffDay && (
                    <div className="absolute inset-0 bg-white border border-slate-100 hover:border-slate-300 rounded-2xl shadow-[0_2px_6px_rgba(0,0,0,0.02)] transition-colors" />
                  )}

                  {/* Subtle Today Badge or Off Badge */}
                  {isToday && !active && !isOffDay && (
                    <span className="absolute -top-1 px-1 bg-amber-400 text-slate-950 font-black text-[8px] rounded-full uppercase tracking-tighter shadow-xs z-10">
                      Today
                    </span>
                  )}

                  {isOffDay && (
                    <span className="absolute -top-1 px-1 bg-slate-300 text-slate-700 font-bold text-[8px] rounded-full uppercase tracking-tighter shadow-xs z-10">
                      Off
                    </span>
                  )}

                  {/* Day of Week */}
                  <span
                    className={`relative z-10 text-[10px] font-bold uppercase tracking-wider transition-colors duration-200 pointer-events-none ${
                      active && !isOffDay ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {day.dayOfWeek}
                  </span>

                  {/* Day Number */}
                  <span
                    className={`relative z-10 text-sm font-extrabold mt-0.5 transition-colors duration-200 pointer-events-none ${
                      active && !isOffDay
                        ? 'text-white'
                        : isOffDay
                        ? 'text-slate-400'
                        : 'text-slate-900'
                    }`}
                  >
                    {day.dayNumber}
                  </span>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      )}

      {/* Mode 2: Expanded Animated Full Calendar with Drag/Swipe to Swap Months */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="calendar-card"
            initial={{ opacity: 0, height: 0, scale: 0.98 }}
            animate={{ opacity: 1, height: 'auto', scale: 1 }}
            exit={{ opacity: 0, height: 0, scale: 0.98 }}
            transition={{ type: 'spring', duration: 0.35, bounce: 0.15 }}
            className="overflow-hidden bg-white border border-slate-200/90 rounded-3xl p-4 shadow-xl shadow-slate-900/5 mt-1"
          >
            {/* Quick Preset Filters */}
            <div className="flex items-center gap-1.5 mb-3.5 pb-2.5 border-b border-slate-100 overflow-x-auto no-scrollbar">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                Quick:
              </span>
              <button
                type="button"
                onClick={() => handleQuickSelect(0)}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer shrink-0"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => handleQuickSelect(1)}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer shrink-0"
              >
                Tomorrow
              </button>
              <button
                type="button"
                onClick={() => {
                  const dist = (6 - today.getDay() + 7) % 7 || 7;
                  handleQuickSelect(dist);
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer shrink-0"
              >
                Weekend
              </button>
            </div>

            {/* Calendar Month Navigation Header */}
            <div className="flex items-center justify-between mb-3 px-1">
              <button
                type="button"
                onClick={handlePrevMonth}
                disabled={isPrevMonthDisabled}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                  isPrevMonthDisabled
                    ? 'text-slate-300 opacity-40 cursor-not-allowed'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-slate-900">
                  {formatMonthYear(currentYear, currentMonth)}
                </span>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((w) => (
                <span
                  key={w}
                  className="text-[10px] font-bold text-slate-400 uppercase tracking-wider py-1"
                >
                  {w}
                </span>
              ))}
            </div>

            {/* Calendar Days Grid with Drag-to-swap Month Support */}
            <div className="relative overflow-hidden min-h-[220px]">
              <AnimatePresence custom={monthDirection} mode="wait">
                <motion.div
                  key={`${currentYear}-${currentMonth}`}
                  custom={monthDirection}
                  variants={monthVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.25}
                  onDragEnd={(_e, info) => {
                    // Drag left swaps to next month, drag right swaps to prev month
                    if (info.offset.x < -40 || info.velocity.x < -300) {
                      handleNextMonth();
                    } else if (info.offset.x > 40 || info.velocity.x > 300) {
                      handlePrevMonth();
                    }
                  }}
                  className="grid grid-cols-7 gap-1 text-center cursor-grab active:cursor-grabbing touch-pan-y"
                >
                  {calendarCells.map((cell, idx) => {
                    const active =
                      cell.isCurrentMonth && isSelected(cell.dayOption);
                    const isDisabled = cell.isPast || !cell.isCurrentMonth;

                    return (
                      <button
                        key={`${cell.dayNumber}-${cell.isCurrentMonth}-${idx}`}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => {
                          if (!isDisabled) {
                            setSelectedDay(cell.dayOption);
                          }
                        }}
                        className={`relative h-10 w-full rounded-xl flex flex-col items-center justify-center text-xs font-bold transition-all ${
                          isDisabled
                            ? 'text-slate-300 cursor-not-allowed opacity-40'
                            : active
                            ? 'text-white z-10'
                            : 'text-slate-800 hover:bg-slate-100 hover:text-slate-950 cursor-pointer'
                        }`}
                      >
                        {/* Smooth active background pill in calendar */}
                        {active && (
                          <motion.div
                            layoutId="activeCalendarDay"
                            className="absolute inset-0 bg-slate-950 rounded-xl shadow-md shadow-slate-950/30"
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 30,
                            }}
                          />
                        )}

                        <span className="relative z-10">{cell.dayNumber}</span>

                        {/* Today indicator dot */}
                        {cell.isToday && (
                          <span
                            className={`relative z-10 w-1 h-1 rounded-full mt-0.5 ${
                              active ? 'bg-amber-400' : 'bg-amber-500'
                            }`}
                          />
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom Confirmation Bar */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
              <div className="text-left">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  Chosen Date
                </span>
                <span className="text-xs font-black text-slate-900 truncate">
                  {selectedDay.fullDate}
                </span>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsOpen(false)}
                className="py-1.5 px-4 bg-slate-950 text-white text-xs font-bold rounded-xl shadow-xs hover:bg-slate-800 flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Confirm</span>
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
