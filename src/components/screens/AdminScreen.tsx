import React, { useState, useRef, useEffect } from 'react';
import { motion, useMotionValue, animate } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  Phone,
  Check,
  X,
  Play,
  RotateCcw,
  Search,
  Bell,
  User,
  UserCheck,
  SkipForward,
  CheckCircle2,
  Shield,
  Ban,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import {
  BarberQueueCustomerItem,
  DayKey,
  QueuePolicyType,
  WorkingDayConfig,
} from '../../types/index.ts';
import { formatShortTime } from '../../utils/dateUtils.ts';
import { AdminSessionsView } from './AdminSessionsView.tsx';
import { BarberHaircutsTab } from './BarberHaircutsTab.tsx';
import { BarberProductsTab } from './BarberProductsTab.tsx';

type AdminTab = 'queue' | 'haircuts' | 'products' | 'schedule' | 'limits' | 'policy';
type FilterStatus = 'all' | 'waiting' | 'notified' | 'in_service' | 'completed';

export const AdminScreen: React.FC = () => {
  const {
    user,
    setScreen,
    barbers,
    boBarberId,
    boDateKey,
    setBoDateKey,
    barberDailyQueue,
    refreshBarberDailyQueue,
    toggleWorkingDay,
    updateWorkingHours,
    updateMaxClients,
    toggleAutoClose,
    updateQueuePolicy,
    checkInCustomer,
    notifyCustomer,
    notifyNextCustomer,
    startCustomerService,
    completeCustomerService,
    skipCustomer,
    cancelCustomerBooking,
    resetBarberQueue,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('queue');
  const [selectedDayKey, setSelectedDayKey] = useState<DayKey | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FilterStatus>('all');
  const [confirmResetModal, setConfirmResetModal] = useState(false);

  const filterContainerRef = useRef<HTMLDivElement>(null);
  const filterTrackRef = useRef<HTMLDivElement>(null);
  const filterX = useMotionValue(0);
  const [maxDragLeft, setMaxDragLeft] = useState(0);

  const updateDragConstraints = () => {
    if (filterContainerRef.current && filterTrackRef.current) {
      const containerWidth = filterContainerRef.current.offsetWidth;
      const trackWidth = filterTrackRef.current.scrollWidth;
      const overflow = trackWidth - containerWidth;
      setMaxDragLeft(overflow > 0 ? -overflow - 16 : 0);
    }
  };

  useEffect(() => {
    updateDragConstraints();
    window.addEventListener('resize', updateDragConstraints);
    return () => window.removeEventListener('resize', updateDragConstraints);
  }, [barberDailyQueue, activeTab]);

  const scrollToChip = (index: number) => {
    if (!filterContainerRef.current || !filterTrackRef.current) return;
    const chipEl = filterTrackRef.current.children[index] as HTMLElement | undefined;
    if (!chipEl) return;
    const targetOffset = -(
      chipEl.offsetLeft -
      filterContainerRef.current.offsetWidth / 2 +
      chipEl.offsetWidth / 2
    );
    const clampedOffset = Math.min(0, Math.max(maxDragLeft, targetOffset));
    animate(filterX, clampedOffset, { type: 'spring', stiffness: 350, damping: 30 });
  };

  if (user?.role === 'admin') {
    return <AdminSessionsView />;
  }

  // Strict RBAC guard if current authenticated session is not a barber
  if (!user || user.role !== 'barber') {
    return (
      <div className="min-h-full pb-8 pt-8 px-5 flex flex-col bg-white text-slate-900 select-none">
        <header className="flex items-center justify-between pb-3 mb-6 border-b border-slate-100">
          <button
            onClick={() => setScreen('profile')}
            className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="text-sm font-black">Barber Back-Office</span>
          <div className="w-9" />
        </header>

        <div className="my-auto bg-slate-50 border border-slate-200/80 rounded-3xl p-6 text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-950 text-amber-400 flex items-center justify-center mx-auto">
            <Shield className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-950">Barber Access Required</h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Your current session ({user?.email || 'Guest'}) does not have Barber Back-Office permissions.
            </p>
          </div>
          <div className="space-y-2 pt-2">
            <button
              type="button"
              onClick={() => setScreen('home')}
              className="w-full py-3 bg-slate-950 hover:bg-slate-900 text-white text-xs font-bold rounded-2xl cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeBoBarber = barbers.find((b) => b.id === boBarberId) || barbers[0];
  const customers = barberDailyQueue?.customers || [];

  const waitingCount = customers.filter((c) => c.queueStatus === 'waiting').length;
  const notifiedCount = customers.filter((c) => c.queueStatus === 'notified').length;
  const inServiceCount = customers.filter((c) => c.queueStatus === 'in_service').length;
  const completedCount = customers.filter((c) => c.queueStatus === 'completed').length;

  const filteredCustomers = customers.filter((c: BarberQueueCustomerItem) => {
    const matchesStatus = statusFilter === 'all' || c.queueStatus === statusFilter;
    const q = searchQuery.toLowerCase().trim();
    const matchesQuery =
      !q ||
      c.clientName.toLowerCase().includes(q) ||
      c.serviceName.toLowerCase().includes(q) ||
      c.clientPhone.includes(q) ||
      `#${c.queueNumber}`.includes(q);
    return matchesStatus && matchesQuery;
  });

  const maxCap = activeBoBarber?.capacityConfig.maxClientsPerDay ?? 15;
  const bookedCount = barberDailyQueue?.activeBookingsCount ?? 0;
  const capacityPct = Math.min(100, Math.round((bookedCount / Math.max(1, maxCap)) * 100));

  const tabs: { id: AdminTab; label: string; badge?: number }[] = [
    {
      id: 'queue',
      label: 'Queue',
      badge: waitingCount + notifiedCount > 0 ? waitingCount + notifiedCount : undefined,
    },
    { id: 'haircuts', label: 'Haircuts', badge: activeBoBarber?.services?.length },
    { id: 'products', label: 'Products', badge: activeBoBarber?.products?.length },
    { id: 'schedule', label: 'Schedule' },
    { id: 'limits', label: 'Limits' },
    { id: 'policy', label: 'Policy' },
  ];

  const filterChips: { id: FilterStatus; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: customers.length },
    { id: 'waiting', label: 'Waiting', count: waitingCount },
    { id: 'notified', label: 'Notified', count: notifiedCount },
    { id: 'in_service', label: 'In Chair', count: inServiceCount },
    { id: 'completed', label: 'Done', count: completedCount },
  ];

  return (
    <div className="min-h-full pb-8 pt-8 px-4 sm:px-5 flex flex-col bg-white text-slate-900 select-none">
      {/* Header */}
      <header className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setScreen('profile')}
            className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Back to profile"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-950 whitespace-nowrap">
              Barber Back-Office
            </h1>
            <p className="text-[11px] font-medium text-slate-400 mt-0.5 whitespace-nowrap">
              {activeBoBarber
                ? `${activeBoBarber.name} · Chair ${activeBoBarber.chairNumber}`
                : user.name}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setScreen('profile')}
          className="text-[11px] font-bold text-slate-900 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ml-2"
        >
          <User className="w-3.5 h-3.5" />
          <span>Profile</span>
        </button>
      </header>

      {/* Date Selector */}
      <div className="flex items-center gap-2 mb-3">
        <input
          type="date"
          value={boDateKey}
          onChange={(e) => {
            if (e.target.value) setBoDateKey(e.target.value);
          }}
          className="flex-1 h-9 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-900"
        />
        <button
          type="button"
          onClick={() => void refreshBarberDailyQueue()}
          className="h-9 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer shrink-0"
        >
          Sync
        </button>
      </div>

      {/* Horizontal Scrollable Segmented Tab Bar */}
      <nav
        aria-label="Barber Back-Office Tabs"
        className="p-1 bg-slate-100/90 rounded-2xl mb-4 flex items-center gap-1 select-none overflow-x-auto no-scrollbar shrink-0 h-11 w-full"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`h-full rounded-xl transition-all flex items-center justify-center gap-1.5 px-3 cursor-pointer select-none shrink-0 ${
                isActive
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="text-xs font-bold whitespace-nowrap tracking-tight">
                {tab.label}
              </span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span
                  className={`text-[9.5px] font-black min-w-4 h-4 px-1 rounded-full shrink-0 flex items-center justify-center leading-none ${
                    isActive ? 'bg-amber-400 text-slate-950' : 'bg-amber-200/90 text-amber-950'
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* HAIRCUTS CRUD TAB */}
      {activeTab === 'haircuts' && activeBoBarber && <BarberHaircutsTab barber={activeBoBarber} />}

      {/* BARBER-SCOPED PRODUCTS CRUD TAB */}
      {activeTab === 'products' && activeBoBarber && <BarberProductsTab barber={activeBoBarber} />}

      {/* TAB 1: DAILY CUSTOMER LIST & LIVE QUEUE ACTIONS */}
      {activeTab === 'queue' && (
        <motion.div
          key="tab-queue-bo"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-3.5"
        >
          {/* Quick Chair Action Bar: Notify Next & Reset Daily Queue */}
          <div className="bg-slate-950 text-white rounded-3xl p-4 shadow-lg space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
                  {barberDailyQueue?.dateString || boDateKey}
                </span>
                <h2 className="text-base font-black text-white">
                  Serving:{' '}
                  {barberDailyQueue?.currentServing
                    ? `Ticket #${barberDailyQueue.currentServing}`
                    : 'No active client'}
                </h2>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-slate-400 block">Daily Load</span>
                <span className="text-sm font-black text-amber-400 tabular-nums">
                  {bookedCount} / {maxCap}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => void notifyNextCustomer()}
                className="py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 active:scale-[0.98] text-white text-xs font-extrabold rounded-2xl flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/20 cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Notify Next</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmResetModal(true)}
                className="py-2.5 px-3 bg-slate-800 hover:bg-slate-700 active:scale-[0.98] text-white text-xs font-bold rounded-2xl flex items-center justify-center gap-1.5 border border-white/10 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Queue</span>
              </button>
            </div>
          </div>

          {/* Search & Filter Chips */}
          <div className="space-y-2.5">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search #ticket, client name, service, phone..."
                className="w-full h-10 pl-10 pr-9 bg-slate-50 border border-slate-200/80 focus:border-slate-900 rounded-2xl text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="w-6 h-6 rounded-full bg-slate-200 text-slate-600 absolute right-2.5 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div ref={filterContainerRef} className="relative overflow-hidden w-full py-0.5 select-none">
              <motion.div
                ref={filterTrackRef}
                drag="x"
                style={{ x: filterX }}
                dragConstraints={{ right: 0, left: maxDragLeft }}
                dragElastic={0.15}
                className="flex items-center gap-1.5 cursor-grab active:cursor-grabbing touch-pan-x w-max"
              >
                {filterChips.map((chip, idx) => {
                  const isSelected = statusFilter === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => {
                        setStatusFilter(chip.id);
                        scrollToChip(idx);
                      }}
                      className={`h-8 px-3 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                        isSelected
                          ? 'bg-slate-950 text-white'
                          : 'bg-slate-100 hover:bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      <span>{chip.label}</span>
                      <span
                        className={`text-[10px] font-extrabold px-1.5 rounded-full ${
                          isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {chip.count}
                      </span>
                    </button>
                  );
                })}
              </motion.div>
            </div>
          </div>

          {/* Daily Customer List */}
          {filteredCustomers.length > 0 ? (
            <div className="space-y-3">
              {filteredCustomers.map((c: BarberQueueCustomerItem) => {
                const isCheckedIn = c.checkInStatus === 'checked_in';
                const isNotified = c.isNotified;
                const isWaitingOrNotified =
                  c.queueStatus === 'waiting' || c.queueStatus === 'notified';
                const isInService = c.queueStatus === 'in_service';
                const isTerminal =
                  c.queueStatus === 'completed' ||
                  c.queueStatus === 'skipped' ||
                  c.queueStatus === 'cancelled';

                return (
                  <div
                    key={c.appointmentId}
                    className={`bg-white rounded-3xl p-4 border space-y-3 transition-all ${
                      isInService
                        ? 'border-amber-400 shadow-md ring-1 ring-amber-400/20'
                        : isNotified
                        ? 'border-emerald-300 shadow-sm'
                        : 'border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)]'
                    }`}
                  >
                    {/* Top Row: Queue #, Client Name, Service, Booking Time, Green Notify Button */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-2xl font-black text-xs flex items-center justify-center shrink-0 ${
                            isInService
                              ? 'bg-amber-400 text-slate-950'
                              : isTerminal
                              ? 'bg-slate-100 text-slate-400'
                              : 'bg-slate-950 text-white'
                          }`}
                        >
                          #{c.queueNumber}
                        </div>

                        <div className="min-w-0">
                          <h3 className="text-sm font-extrabold text-slate-900 truncate">
                            {c.clientName}
                          </h3>
                          <p className="text-xs font-medium text-slate-500 truncate">
                            {c.serviceName} · {c.durationMinutes}m · ${c.price}
                          </p>
                          <span className="text-[10px] text-slate-400 font-medium block mt-0.5">
                            Booked {formatShortTime(c.bookingCreatedAt)}
                          </span>
                        </div>
                      </div>

                      {/* Prominent Green Notify Button next to eligible customers */}
                      {c.canNotify ? (
                        <button
                          type="button"
                          onClick={() => void notifyCustomer(c.appointmentId)}
                          className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm shadow-emerald-600/25 cursor-pointer shrink-0"
                        >
                          <Bell className="w-3.5 h-3.5" />
                          <span>Notify</span>
                        </button>
                      ) : isNotified ? (
                        <span className="px-2.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-extrabold flex items-center gap-1 shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          <span>
                            Sent {c.notifiedAt ? `· ${formatShortTime(c.notifiedAt)}` : ''}
                          </span>
                        </span>
                      ) : null}
                    </div>

                    {/* Explicit Status Badges Grid */}
                    <div className="grid grid-cols-3 gap-1.5 bg-slate-50 border border-slate-100 rounded-2xl p-2 text-[10px]">
                      <div>
                        <span className="text-slate-400 block">Booking</span>
                        <span className="font-extrabold text-slate-800 capitalize">
                          {c.bookingStatus.replace('_', ' ')}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Queue</span>
                        <span className="font-extrabold text-slate-800 capitalize">
                          {c.queueStatus.replace('_', ' ')}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Arrival</span>
                        <span
                          className={`font-extrabold ${
                            isCheckedIn ? 'text-emerald-700' : 'text-amber-600'
                          }`}
                        >
                          {isCheckedIn ? 'Checked In' : 'Not Arrived'}
                        </span>
                      </div>
                    </div>

                    {c.clientPhone && (
                      <div className="flex items-center justify-between text-[11px] text-slate-500 px-1">
                        <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
                          <Phone className="w-3 h-3 text-slate-400" />
                          {c.clientPhone}
                        </span>
                        {c.notificationDeliveryStatus && (
                          <span className="text-[10px] font-bold text-slate-400">
                            Delivery: {c.notificationDeliveryStatus.toUpperCase()}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Action Controls */}
                    {!isTerminal && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                        {!isCheckedIn && isWaitingOrNotified && (
                          <button
                            type="button"
                            onClick={() => void checkInCustomer(c.appointmentId)}
                            className="flex-1 min-w-[90px] py-2 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Check In</span>
                          </button>
                        )}

                        {isWaitingOrNotified && (
                          <button
                            type="button"
                            onClick={() => void startCustomerService(c.appointmentId)}
                            className="flex-1 min-w-[95px] py-2 px-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-amber-400 text-amber-400" />
                            <span>Start Service</span>
                          </button>
                        )}

                        {isInService && (
                          <button
                            type="button"
                            onClick={() => void completeCustomerService(c.appointmentId)}
                            className="flex-1 min-w-[120px] py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Complete Service</span>
                          </button>
                        )}

                        {isWaitingOrNotified && (
                          <button
                            type="button"
                            onClick={() => void skipCustomer(c.appointmentId)}
                            className="py-2 px-2.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                            title="Skip no-show client"
                          >
                            <SkipForward className="w-3.5 h-3.5" />
                            <span>Skip</span>
                          </button>
                        )}

                        {isWaitingOrNotified && (
                          <button
                            type="button"
                            onClick={() => void cancelCustomerBooking(c.appointmentId, 'Cancelled by barber')}
                            className="py-2 px-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                            title="Cancel booking"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Cancel</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-slate-50 rounded-3xl p-8 text-center border border-slate-100 space-y-2">
              <p className="text-xs font-bold text-slate-800">No customers in this view</p>
              <p className="text-[11px] text-slate-400">
                Try switching the filter chip or choosing a different date above.
              </p>
            </div>
          )}
        </motion.div>
      )}

      {/* TAB 2: WORKING DAYS SCHEDULE */}
      {activeTab === 'schedule' && activeBoBarber && (
        <motion.div
          key="tab-schedule-bo"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="bg-slate-50 rounded-3xl p-4 border border-slate-100">
            <div className="flex items-center justify-between mb-1.5">
              <h2 className="text-sm font-extrabold text-slate-900">Working Days & Shift Hours</h2>
              <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                MongoDB Synced
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Days toggled OFF are immediately unavailable for daily client bookings.
            </p>
          </div>

          <div className="bg-white rounded-3xl border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] divide-y divide-slate-100 overflow-hidden">
            {activeBoBarber.workingDays.map((day: WorkingDayConfig) => {
              const isSelected = selectedDayKey === day.dayKey;
              return (
                <div key={day.dayKey} className={`p-3.5 ${!day.enabled ? 'bg-slate-50/60' : 'bg-white'}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span
                        className={`text-xs font-black w-10 text-center py-1.5 rounded-xl ${
                          day.enabled ? 'bg-slate-950 text-white' : 'bg-slate-200 text-slate-400'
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
                          {day.enabled ? `${day.startTime} - ${day.endTime}` : 'Off Day'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {day.enabled && (
                        <button
                          onClick={() => setSelectedDayKey(isSelected ? null : day.dayKey)}
                          className="text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          {isSelected ? 'Done' : 'Hours'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void toggleWorkingDay(day.dayKey)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                          day.enabled ? 'bg-slate-950' : 'bg-slate-300'
                        }`}
                        role="switch"
                        aria-checked={day.enabled}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                            day.enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {isSelected && day.enabled && (
                    <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <label className="text-slate-500 font-semibold">Start:</label>
                        <select
                          value={day.startTime}
                          onChange={(e) =>
                            void updateWorkingHours(day.dayKey, e.target.value, day.endTime)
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
                            void updateWorkingHours(day.dayKey, day.startTime, e.target.value)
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
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </motion.div>
      )}

      {/* TAB 3: DAILY CAPACITY LIMITS */}
      {activeTab === 'limits' && activeBoBarber && (
        <motion.div
          key="tab-limits-bo"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] text-center space-y-4">
            <span className="text-xs font-black uppercase tracking-wider text-slate-400">
              Daily Booking Capacity
            </span>

            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => void updateMaxClients(maxCap - 1)}
                className="w-12 h-12 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-black text-xl flex items-center justify-center cursor-pointer"
              >
                -
              </button>

              <div className="min-w-[100px]">
                <span className="text-4xl font-black text-slate-950 tabular-nums">{maxCap}</span>
                <span className="block text-xs font-bold text-slate-400 mt-0.5">clients / day</span>
              </div>

              <button
                type="button"
                onClick={() => void updateMaxClients(maxCap + 1)}
                className="w-12 h-12 rounded-2xl bg-slate-950 hover:bg-slate-900 text-white font-black text-xl flex items-center justify-center cursor-pointer shadow-md"
              >
                +
              </button>
            </div>

            <div className="flex items-center justify-center gap-1.5 pt-2 border-t border-slate-100">
              {[8, 10, 12, 15, 20].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => void updateMaxClients(num)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                    maxCap === num
                      ? 'bg-slate-950 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-extrabold text-slate-900">Selected Day Load</span>
              <span className="font-bold text-slate-600 tabular-nums">
                {bookedCount} / {maxCap} booked ({capacityPct}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  capacityPct >= 100
                    ? 'bg-red-500'
                    : capacityPct > 75
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
                }`}
                style={{ width: `${capacityPct}%` }}
              />
            </div>
          </div>

          <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-[0_2px_12px_rgba(0,0,0,0.03)] flex items-center justify-between">
            <div>
              <span className="text-xs sm:text-sm font-bold text-slate-900 block">
                Auto-Close When Full
              </span>
              <span className="text-[11px] text-slate-400">
                Enforce atomic cap when max capacity is reached
              </span>
            </div>

            <button
              type="button"
              onClick={() => void toggleAutoClose()}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                activeBoBarber.capacityConfig.autoCloseWhenFull ? 'bg-slate-950' : 'bg-slate-300'
              }`}
              role="switch"
              aria-checked={activeBoBarber.capacityConfig.autoCloseWhenFull}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                  activeBoBarber.capacityConfig.autoCloseWhenFull
                    ? 'translate-x-5'
                    : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </motion.div>
      )}

      {/* TAB 4: DOMAIN QUEUE POLICY SELECTION */}
      {activeTab === 'policy' && activeBoBarber && (
        <motion.div
          key="tab-policy-bo"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <div className="bg-slate-50 rounded-3xl p-4 border border-slate-100">
            <h2 className="text-sm font-extrabold text-slate-900 mb-1">
              Queue Ordering Strategy
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Isolated in the domain layer — switches how eligible waiting clients are prioritized in real time.
            </p>
          </div>

          {(
            [
              {
                id: 'hybrid' as QueuePolicyType,
                title: 'Hybrid Policy (Default)',
                desc: 'Arrived / checked-in clients are served first in ticket order, followed by not-yet-arrived bookings.',
              },
              {
                id: 'fifo' as QueuePolicyType,
                title: 'Strict Booking Order (FIFO)',
                desc: 'Strictly follows ticket queue numbers regardless of check-in status.',
              },
              {
                id: 'checked_in_first' as QueuePolicyType,
                title: 'Checked-In Priority',
                desc: 'Prioritizes arrived clients by exact check-in arrival timestamp.',
              },
            ] as const
          ).map((policy) => {
            const active = activeBoBarber.capacityConfig.queuePolicy === policy.id;
            return (
              <button
                key={policy.id}
                type="button"
                onClick={() => void updateQueuePolicy(policy.id)}
                className={`w-full text-left p-4 rounded-3xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-slate-950 border-slate-950 text-white shadow-md'
                    : 'bg-white border-slate-100 hover:border-slate-300 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm font-extrabold">{policy.title}</span>
                  {active && <Check className="w-4 h-4 text-amber-400 stroke-[3]" />}
                </div>
                <p
                  className={`text-[11px] mt-1 leading-relaxed ${
                    active ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {policy.desc}
                </p>
              </button>
            );
          })}
        </motion.div>
      )}

      {/* Safeguarded Reset Confirmation Modal */}
      {confirmResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 max-w-xs w-full shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-950">Reset Daily Queue?</h3>
              <p className="text-xs text-slate-500 mt-1">
                Safe reset clears completed queues. Use Force Reset only if you want to cancel remaining active clients for {boDateKey}.
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmResetModal(false);
                  void resetBarberQueue(false);
                }}
                className="w-full py-2.5 bg-slate-950 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Safe Reset (If Idle)
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmResetModal(false);
                  void resetBarberQueue(true);
                }}
                className="w-full py-2.5 bg-red-600 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Force Reset All Remaining
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetModal(false)}
                className="w-full py-2 text-slate-500 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
