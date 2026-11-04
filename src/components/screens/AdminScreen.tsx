import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Phone,
  Check,
  X,
  Play,
  RotateCcw,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { DayKey, WorkingDayConfig, Appointment } from '../../types/index.ts';

type AdminTab = 'requests' | 'schedule' | 'limits' | 'queue';

export const AdminScreen: React.FC = () => {
  const {
    setScreen,
    workingDays,
    toggleWorkingDay,
    updateWorkingHours,
    capacityConfig,
    updateMaxClients,
    toggleAutoClose,
    appointments,
    acceptAppointment,
    declineAppointment,
    pendingAppointments,
    pendingRequestsCount,
    queueList,
    advanceQueue,
    resetQueue,
    estimatedWait,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('requests');
  const [selectedDayKey, setSelectedDayKey] = useState<DayKey | null>(null);

  // Accepted upcoming appointments
  const acceptedAppointments = appointments.filter(
    (a) => a.status === 'upcoming' && a.approvalStatus === 'accepted'
  );

  // Today's count for capacity meter
  const todayBookedCount = appointments.filter(
    (a) => a.approvalStatus === 'accepted'
  ).length;

  const capacityPercentage = Math.min(
    100,
    Math.round((todayBookedCount / capacityConfig.maxClientsPerDay) * 100)
  );

  const tabs: { id: AdminTab; label: string; badge?: number }[] = [
    {
      id: 'requests',
      label: 'Requests',
      badge: pendingRequestsCount > 0 ? pendingRequestsCount : undefined,
    },
    { id: 'schedule', label: 'Schedule' },
    { id: 'limits', label: 'Limits' },
    { id: 'queue', label: 'Queue' },
  ];

  return (
    <div className="min-h-full pb-8 pt-8 px-5 flex flex-col bg-white text-slate-900 select-none">
      {/* Top Admin Header Navigation */}
      <header className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setScreen('profile')}
            className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Back to profile"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="text-base font-black tracking-tight text-slate-950">
                Barber Admin Portal
              </h1>
              <span className="bg-amber-100 text-amber-900 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                Chair 1
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-400 mt-0.5">
              Yassine · Senior Barber
            </p>
          </div>
        </div>

        {/* Quick Return to Client View */}
        <button
          onClick={() => setScreen('home')}
          className="text-xs font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 shrink-0"
        >
          <span>Client App</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </header>

      {/* Responsive Segmented Tab Bar with Spring Pill */}
      <nav
        aria-label="Admin Navigation Tabs"
        className="grid grid-cols-4 gap-1 p-1 bg-slate-100/90 rounded-2xl mb-4 relative"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative py-2.5 px-1 text-xs font-bold rounded-xl transition-all flex items-center justify-center gap-1 cursor-pointer select-none truncate ${
                isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeAdminTabPill"
                  className="absolute inset-0 bg-slate-950 rounded-xl shadow-xs"
                  transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                />
              )}
              <span className="relative z-10 truncate">{tab.label}</span>
              {tab.badge !== undefined && (
                <span
                  className={`relative z-10 text-[10px] font-black px-1.5 py-0.2 rounded-full shrink-0 ${
                    isActive
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-amber-200/90 text-amber-950'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* TAB 1: PENDING APPOINTMENT REQUESTS & ACCEPT/DECLINE FLOW */}
      {activeTab === 'requests' && (
        <motion.div
          key="tab-requests"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-4"
        >
          {/* Compact Status Callout */}
          <div className="bg-amber-50/80 border border-amber-200/70 rounded-2xl p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 shrink-0">
              <AlertCircle className="w-4 h-4" />
            </div>
            <div className="text-xs min-w-0">
              <span className="font-bold text-amber-950 block">
                {pendingRequestsCount > 0
                  ? `${pendingRequestsCount} Pending Client Requests`
                  : 'All Caught Up'}
              </span>
              <p className="text-[11px] text-amber-900/80 mt-0.5 truncate">
                {pendingRequestsCount > 0
                  ? 'Accept to confirm slot & assign queue place.'
                  : 'No client appointments awaiting approval.'}
              </p>
            </div>
          </div>

          {/* Pending Requests List */}
          {pendingAppointments.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
                Needs Approval ({pendingAppointments.length})
              </h2>

              {pendingAppointments.map((apt: Appointment) => (
                <div
                  key={apt.id}
                  className="bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] hover:border-slate-200 transition-all space-y-3"
                >
                  {/* Client & Service Info Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-full bg-slate-950 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs">
                        {apt.clientName.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">
                            {apt.clientName}
                          </h3>
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                            Requested
                          </span>
                        </div>
                        <p className="text-xs font-medium text-slate-400 mt-0.5">
                          {apt.serviceName || 'Haircut & Styling'}
                        </p>
                      </div>
                    </div>

                    <span className="text-[11px] text-slate-400 font-medium">
                      {apt.requestedAt || 'Just now'}
                    </span>
                  </div>

                  {/* Date & Time Sub-card */}
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3 flex items-center justify-between text-xs font-semibold text-slate-700">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>{apt.dateString}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{apt.timeSlot}</span>
                    </div>
                  </div>

                  {/* Phone Row */}
                  {apt.clientPhone && (
                    <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="tabular-nums font-medium">{apt.clientPhone}</span>
                    </div>
                  )}

                  {/* Action Buttons (Consistent height, radius, and borders) */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      onClick={() => declineAppointment(apt.id)}
                      className="h-11 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5 text-red-500" />
                      <span>Decline</span>
                    </button>

                    <button
                      onClick={() => acceptAppointment(apt.id)}
                      className="h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/20 transition-all cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Accept Booking</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Confirmed Appointments Section */}
          <div className="space-y-2.5 pt-2">
            <h2 className="text-xs font-black uppercase tracking-wider text-slate-400 px-1">
              Confirmed Appointments ({acceptedAppointments.length})
            </h2>

            {acceptedAppointments.length > 0 ? (
              <div className="bg-white rounded-3xl p-3 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] divide-y divide-slate-100">
                {acceptedAppointments.map((apt: Appointment) => (
                  <div
                    key={apt.id}
                    className="py-2.5 px-2 flex items-center justify-between text-xs first:pt-1 last:pb-1"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs shrink-0">
                        <Check className="w-4 h-4 stroke-[2.5]" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">
                          {apt.clientName}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {apt.dateString} · {apt.timeSlot}
                        </span>
                      </div>
                    </div>

                    <span className="bg-slate-100 text-slate-800 font-bold text-[10px] px-2.5 py-1 rounded-full shrink-0">
                      Confirmed
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-slate-50 rounded-3xl p-6 text-center border border-slate-100">
                <p className="text-xs font-semibold text-slate-400">
                  No confirmed bookings yet.
                </p>
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* TAB 2: SCHEDULE & WORKING DAYS CONFIGURATION */}
      {activeTab === 'schedule' && (
        <motion.div
          key="tab-schedule"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-4"
        >
          {/* Header Description */}
          <div className="bg-slate-50 rounded-3xl p-4 border border-slate-100">
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="text-sm font-extrabold text-slate-900">
                Working Days & Shift Hours
              </h2>
              <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                Live Sync
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Days toggled OFF are immediately marked unavailable on the client booking calendar.
            </p>
          </div>

          {/* Days of Week List */}
          <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] divide-y divide-slate-100 overflow-hidden">
            {workingDays.map((day: WorkingDayConfig) => {
              const isSelected = selectedDayKey === day.dayKey;

              return (
                <div
                  key={day.dayKey}
                  className={`p-3.5 transition-colors ${
                    !day.enabled ? 'bg-slate-50/60' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-black w-10 text-center py-1.5 rounded-xl transition-colors ${
                          day.enabled
                            ? 'bg-slate-950 text-white'
                            : 'bg-slate-200 text-slate-400'
                        }`}
                      >
                        {day.dayKey}
                      </span>
                      <div>
                        <span
                          className={`text-sm font-bold block ${
                            day.enabled ? 'text-slate-900' : 'text-slate-400'
                          }`}
                        >
                          {day.name}
                        </span>
                        <span className="text-[11px] text-slate-400 font-medium">
                          {day.enabled
                            ? `${day.startTime} - ${day.endTime}`
                            : 'Off Day (Shop Closed)'}
                        </span>
                      </div>
                    </div>

                    {/* Toggle and Hours Edit Trigger */}
                    <div className="flex items-center gap-3">
                      {day.enabled && (
                        <button
                          onClick={() =>
                            setSelectedDayKey(isSelected ? null : day.dayKey)
                          }
                          className="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          {isSelected ? 'Done' : 'Hours'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleWorkingDay(day.dayKey)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                          day.enabled ? 'bg-slate-950' : 'bg-slate-300'
                        }`}
                        role="switch"
                        aria-checked={day.enabled}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                            day.enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Inline Hours Editor */}
                  {isSelected && day.enabled && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <label className="text-slate-500 font-semibold">Start:</label>
                        <select
                          value={day.startTime}
                          onChange={(e) =>
                            updateWorkingHours(day.dayKey, e.target.value, day.endTime)
                          }
                          className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 font-bold text-slate-900"
                        >
                          <option value="08:00">08:00 AM</option>
                          <option value="09:00">09:00 AM</option>
                          <option value="10:00">10:00 AM</option>
                          <option value="11:00">11:00 AM</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="text-slate-500 font-semibold">End:</label>
                        <select
                          value={day.endTime}
                          onChange={(e) =>
                            updateWorkingHours(day.dayKey, day.startTime, e.target.value)
                          }
                          className="bg-slate-50 border border-slate-200 rounded-xl px-2 py-1 font-bold text-slate-900"
                        >
                          <option value="17:00">05:00 PM</option>
                          <option value="18:00">06:00 PM</option>
                          <option value="19:00">07:00 PM</option>
                          <option value="20:00">08:00 PM</option>
                          <option value="21:00">09:00 PM</option>
                        </select>
                      </div>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Quick Schedule Presets */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                workingDays.forEach((d) => {
                  if (d.dayKey === 'SUN' && d.enabled) toggleWorkingDay('SUN');
                  if (d.dayKey !== 'SUN' && !d.enabled) toggleWorkingDay(d.dayKey);
                });
              }}
              className="flex-1 py-2.5 px-3 text-xs font-bold rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
            >
              Mon - Sat Standard
            </button>
            <button
              onClick={() => {
                workingDays.forEach((d) => {
                  if (!d.enabled) toggleWorkingDay(d.dayKey);
                });
              }}
              className="flex-1 py-2.5 px-3 text-xs font-bold rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer"
            >
              Open 7 Days
            </button>
          </div>
        </motion.div>
      )}

      {/* TAB 3: DAILY CLIENT CAPACITY LIMITS */}
      {activeTab === 'limits' && (
        <motion.div
          key="tab-limits"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-4"
        >
          {/* Main Capacity Stepper Card */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] text-center space-y-4">
            <span className="text-xs font-black uppercase tracking-wider text-slate-400">
              Daily Limit of Clients
            </span>

            {/* Big Stepper Display */}
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => updateMaxClients(capacityConfig.maxClientsPerDay - 1)}
                className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-900 font-black text-xl flex items-center justify-center cursor-pointer transition-all"
                aria-label="Decrease client limit"
              >
                -
              </button>

              <div className="min-w-[100px]">
                <span className="text-4xl font-black text-slate-950 tabular-nums">
                  {capacityConfig.maxClientsPerDay}
                </span>
                <span className="block text-xs font-bold text-slate-400 mt-0.5">
                  clients / day
                </span>
              </div>

              <button
                type="button"
                onClick={() => updateMaxClients(capacityConfig.maxClientsPerDay + 1)}
                className="w-12 h-12 rounded-2xl bg-slate-950 hover:bg-slate-900 active:scale-95 text-white font-black text-xl flex items-center justify-center cursor-pointer transition-all shadow-md shadow-slate-950/20"
                aria-label="Increase client limit"
              >
                +
              </button>
            </div>

            {/* Quick Preset Chips */}
            <div className="flex items-center justify-center gap-1.5 pt-2 border-t border-slate-100">
              {[6, 8, 10, 12, 16].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => updateMaxClients(num)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    capacityConfig.maxClientsPerDay === num
                      ? 'bg-slate-950 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          {/* Real-time Capacity Progress Bar */}
          <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-900">
                Today's Booked Capacity
              </span>
              <span className="font-bold text-slate-600 tabular-nums">
                {todayBookedCount} / {capacityConfig.maxClientsPerDay} booked ({capacityPercentage}%)
              </span>
            </div>

            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-100">
              <motion.div
                className={`h-full rounded-full transition-all duration-300 ${
                  capacityPercentage >= 100
                    ? 'bg-red-500'
                    : capacityPercentage > 75
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${capacityPercentage}%` }}
              />
            </div>

            <p className="text-[11px] text-slate-400">
              When full, clients booking this day will be prompted to pick an alternative day.
            </p>
          </div>

          {/* Auto-Close Switch */}
          <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex items-center justify-between">
            <div>
              <span className="text-xs sm:text-sm font-bold text-slate-900 block">
                Auto-Close Booking When Full
              </span>
              <span className="text-[11px] text-slate-400">
                Prevent overbooking past daily client limit
              </span>
            </div>

            <button
              type="button"
              onClick={toggleAutoClose}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                capacityConfig.autoCloseWhenFull ? 'bg-slate-950' : 'bg-slate-300'
              }`}
              role="switch"
              aria-checked={capacityConfig.autoCloseWhenFull}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                  capacityConfig.autoCloseWhenFull ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </motion.div>
      )}

      {/* TAB 4: LIVE CHAIR QUEUE MANAGEMENT */}
      {activeTab === 'queue' && (
        <motion.div
          key="tab-queue"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-4"
        >
          {/* Dark Hero Card */}
          <div className="bg-slate-950 text-white rounded-3xl p-5 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                  Active Chair Session
                </span>
                <h3 className="text-xl font-black text-white">
                  Chair 1 · Live Queue
                </h3>
              </div>

              <div className="text-right">
                <span className="text-xs text-slate-400 block">Est. Wait</span>
                <span className="text-lg font-bold text-amber-400 tabular-nums">
                  ~{estimatedWait} min
                </span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                onClick={advanceQueue}
                className="py-3 px-3 bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 text-xs font-black rounded-2xl flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                <span>Call Next Client</span>
              </button>

              <button
                onClick={resetQueue}
                className="py-3 px-3 bg-slate-800 hover:bg-slate-700 active:scale-95 text-white text-xs font-bold rounded-2xl flex items-center justify-center gap-1.5 transition-all cursor-pointer border border-white/10"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Queue</span>
              </button>
            </div>
          </div>

          {/* Current Queue List */}
          <div className="bg-white rounded-3xl p-3 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-1.5">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 px-2 py-1">
              Queue Position Roster
            </h4>

            {queueList.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between p-2.5 rounded-2xl text-xs transition-colors ${
                  item.isUser
                    ? 'bg-amber-50 text-amber-950 font-bold border border-amber-200'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-black text-slate-400 min-w-[20px]">
                    {item.number}
                  </span>
                  <span className="font-semibold">{item.name || `Client ${item.number}`}</span>
                  {item.isUser && (
                    <span className="bg-amber-300 text-amber-950 text-[9px] font-extrabold px-1.5 py-0.5 rounded-sm">
                      App User
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      item.status === 'In service'
                        ? 'bg-emerald-500 ring-2 ring-emerald-200'
                        : item.status === 'Finished'
                        ? 'bg-slate-300'
                        : 'bg-amber-400'
                    }`}
                  />
                  <span className="font-bold text-slate-600">{item.status}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
};
