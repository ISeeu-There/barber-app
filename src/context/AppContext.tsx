import React, { createContext, useContext, useState } from 'react';
import {
  ScreenType,
  AppointmentsTab,
  Barber,
  DayOption,
  Appointment,
  QueueEntry,
  UserProfile,
  WorkingDayConfig,
  DailyCapacityConfig,
  DayKey,
} from '../types/index.ts';
import {
  BARBERS,
  DAYS_LIST,
  INITIAL_APPOINTMENTS,
  INITIAL_QUEUE,
  INITIAL_USER,
  INITIAL_WORKING_DAYS,
  INITIAL_CAPACITY_CONFIG,
} from '../data/mockData.ts';

interface AppContextType {
  screen: ScreenType;
  setScreen: (s: ScreenType) => void;
  selectedBarber: Barber;
  setSelectedBarber: (b: Barber) => void;
  selectedDay: DayOption;
  setSelectedDay: (d: DayOption) => void;
  selectedTimeSlot: string;
  setSelectedTimeSlot: (t: string) => void;
  appointments: Appointment[];
  activeTab: AppointmentsTab;
  setActiveTab: (t: AppointmentsTab) => void;
  latestConfirmedAppointment: Appointment | null;
  queueList: QueueEntry[];
  estimatedWait: number;
  user: UserProfile;
  setUser: React.Dispatch<React.SetStateAction<UserProfile>>;
  infoBarberModal: Barber | null;
  setInfoBarberModal: (b: Barber | null) => void;
  showLockScreenNotification: boolean;
  setShowLockScreenNotification: (b: boolean) => void;
  showAdminModal: boolean;
  setShowAdminModal: (b: boolean) => void;
  notificationToast: string | null;
  setNotificationToast: (s: string | null) => void;
  isPhoneFrame: boolean;
  setIsPhoneFrame: (b: boolean) => void;

  // Admin Configuration & Controls
  workingDays: WorkingDayConfig[];
  setWorkingDays: React.Dispatch<React.SetStateAction<WorkingDayConfig[]>>;
  toggleWorkingDay: (dayKey: DayKey) => void;
  updateWorkingHours: (dayKey: DayKey, startTime: string, endTime: string) => void;
  capacityConfig: DailyCapacityConfig;
  setCapacityConfig: React.Dispatch<React.SetStateAction<DailyCapacityConfig>>;
  updateMaxClients: (count: number) => void;
  toggleAutoClose: () => void;

  // Appointment Actions (Client Request -> Admin Accept/Decline)
  bookCurrentAppointment: () => void;
  acceptAppointment: (id: string) => void;
  declineAppointment: (id: string, reason?: string) => void;
  pendingAppointments: Appointment[];
  pendingRequestsCount: number;

  // Queue Progression
  advanceQueue: () => void;
  resetQueue: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenType>('splash');
  const [selectedBarber, setSelectedBarber] = useState<Barber>(BARBERS[0]); // Yassine
  const [selectedDay, setSelectedDay] = useState<DayOption>(DAYS_LIST[2]); // WED 15
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('10:00');
  const [appointments, setAppointments] = useState<Appointment[]>(INITIAL_APPOINTMENTS);
  const [activeTab, setActiveTab] = useState<AppointmentsTab>('upcoming');
  const [latestConfirmedAppointment, setLatestConfirmedAppointment] = useState<Appointment | null>(
    INITIAL_APPOINTMENTS[0]
  );
  const [queueList, setQueueList] = useState<QueueEntry[]>(INITIAL_QUEUE);
  const [estimatedWait, setEstimatedWait] = useState<number>(10);
  const [user, setUser] = useState<UserProfile>(INITIAL_USER);
  const [infoBarberModal, setInfoBarberModal] = useState<Barber | null>(null);
  const [showLockScreenNotification, setShowLockScreenNotification] = useState<boolean>(false);
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [notificationToast, setNotificationToast] = useState<string | null>(null);
  const [isPhoneFrame, setIsPhoneFrame] = useState<boolean>(true);

  // Admin Configurations
  const [workingDays, setWorkingDays] = useState<WorkingDayConfig[]>(INITIAL_WORKING_DAYS);
  const [capacityConfig, setCapacityConfig] = useState<DailyCapacityConfig>(INITIAL_CAPACITY_CONFIG);

  // Toggle day on/off
  const toggleWorkingDay = (dayKey: DayKey) => {
    setWorkingDays((prev) =>
      prev.map((d) => {
        if (d.dayKey === dayKey) {
          const nextState = !d.enabled;
          setNotificationToast(
            `${d.name} set to ${nextState ? 'Working Day' : 'OFF (Closed)'}`
          );
          return { ...d, enabled: nextState };
        }
        return d;
      })
    );
  };

  // Update working hours
  const updateWorkingHours = (dayKey: DayKey, startTime: string, endTime: string) => {
    setWorkingDays((prev) =>
      prev.map((d) => (d.dayKey === dayKey ? { ...d, startTime, endTime } : d))
    );
    setNotificationToast(`Hours updated for ${dayKey}: ${startTime} - ${endTime}`);
  };

  // Update daily capacity limit
  const updateMaxClients = (count: number) => {
    const clamped = Math.max(1, Math.min(30, count));
    setCapacityConfig((prev) => ({ ...prev, maxClientsPerDay: clamped }));
    setNotificationToast(`Daily client limit set to ${clamped} clients/day`);
  };

  const toggleAutoClose = () => {
    setCapacityConfig((prev) => {
      const next = !prev.autoCloseWhenFull;
      setNotificationToast(`Auto-close full days ${next ? 'enabled' : 'disabled'}`);
      return { ...prev, autoCloseWhenFull: next };
    });
  };

  // Client requests appointment -> Created in 'pending' status
  const bookCurrentAppointment = () => {
    // Check if the barber works on this day
    const dayConfig = workingDays.find((w) => w.dayKey === selectedDay.dayOfWeek);
    if (dayConfig && !dayConfig.enabled) {
      setNotificationToast(`Cannot request: ${selectedBarber.name} is off on ${dayConfig.name}s.`);
      return;
    }

    // Check capacity for this day
    const bookedForDay = appointments.filter(
      (a) => a.dateString === selectedDay.fullDate && a.approvalStatus === 'accepted'
    ).length;

    if (bookedForDay >= capacityConfig.maxClientsPerDay) {
      setNotificationToast(
        `This day has reached the maximum limit of ${capacityConfig.maxClientsPerDay} clients.`
      );
      return;
    }

    const newApt: Appointment = {
      id: `apt_${Date.now()}`,
      barberId: selectedBarber.id,
      barberName: selectedBarber.name,
      barberRole: selectedBarber.role,
      barberAvatar: selectedBarber.avatar,
      barberRating: selectedBarber.rating,
      dateString: selectedDay.fullDate,
      dayAbbr: selectedDay.dayOfWeek,
      dayNumber: selectedDay.dayNumber,
      monthAbbr: selectedDay.month,
      timeSlot: `${selectedTimeSlot} AM`,
      queuePosition: queueList.length + 1,
      status: 'upcoming',
      approvalStatus: 'pending', // Pending approval by barber!
      clientName: user.name,
      clientPhone: user.phone,
      clientEmail: user.email,
      serviceName: 'Haircut & Styling',
      requestedAt: 'Just now',
    };

    setAppointments((prev) => [newApt, ...prev]);
    setLatestConfirmedAppointment(newApt);
    setScreen('confirmation');
    setNotificationToast('Appointment request sent! Awaiting barber approval.');
  };

  // Admin accepts appointment
  const acceptAppointment = (id: string) => {
    setAppointments((prev) =>
      prev.map((apt) => {
        if (apt.id === id) {
          const updated: Appointment = {
            ...apt,
            approvalStatus: 'accepted',
          };
          return updated;
        }
        return apt;
      })
    );

    const target = appointments.find((a) => a.id === id);
    if (target) {
      // Add or update to queue
      setQueueList((prev) => {
        const nextNum = prev.length + 1;
        const exists = prev.some((q) => q.name === target.clientName);
        if (!exists) {
          return [
            ...prev,
            {
              id: Date.now(),
              number: `#${nextNum}`,
              status: 'Waiting',
              time: target.timeSlot,
              isUser: target.clientName === user.name,
              name: target.clientName,
            },
          ];
        }
        return prev;
      })
      setNotificationToast(`Accepted appointment for ${target.clientName} (${target.timeSlot})`);
    }
  };

  // Admin declines appointment
  const declineAppointment = (id: string, reason = 'Barber schedule conflict') => {
    setAppointments((prev) =>
      prev.map((apt) => {
        if (apt.id === id) {
          return {
            ...apt,
            approvalStatus: 'declined',
            declineReason: reason,
          };
        }
        return apt;
      })
    );

    const target = appointments.find((a) => a.id === id);
    setNotificationToast(
      `Declined request from ${target ? target.clientName : 'Client'}. Client notified.`
    );
  };

  const pendingAppointments = appointments.filter(
    (a) => a.status === 'upcoming' && a.approvalStatus === 'pending'
  );
  const pendingRequestsCount = pendingAppointments.length;

  const advanceQueue = () => {
    setQueueList((prev) => {
      const inServiceIndex = prev.findIndex((q) => q.status === 'In service');
      if (inServiceIndex !== -1 && inServiceIndex + 1 < prev.length) {
        const updated = [...prev];
        updated[inServiceIndex] = { ...updated[inServiceIndex], status: 'Finished' };

        const nextInService = updated[inServiceIndex + 1];
        if (nextInService.isUser) {
          updated[inServiceIndex + 1] = {
            ...nextInService,
            status: 'In service',
          };
          setEstimatedWait(0);
          setNotificationToast("It's your turn! Please step to Yassine's chair now.");
        } else {
          updated[inServiceIndex + 1] = {
            ...nextInService,
            status: 'In service',
          };
          setEstimatedWait(Math.max(0, estimatedWait - 5));
          setNotificationToast(`Queue advanced: ${nextInService.name || 'Client'} in chair.`);
        }
        return updated;
      }
      return prev;
    });
  };

  const resetQueue = () => {
    setQueueList(INITIAL_QUEUE);
    setEstimatedWait(10);
    setNotificationToast('Queue reset to initial state.');
  };

  return (
    <AppContext.Provider
      value={{
        screen,
        setScreen,
        selectedBarber,
        setSelectedBarber,
        selectedDay,
        setSelectedDay,
        selectedTimeSlot,
        setSelectedTimeSlot,
        appointments,
        activeTab,
        setActiveTab,
        latestConfirmedAppointment,
        queueList,
        estimatedWait,
        user,
        setUser,
        infoBarberModal,
        setInfoBarberModal,
        showLockScreenNotification,
        setShowLockScreenNotification,
        showAdminModal,
        setShowAdminModal,
        notificationToast,
        setNotificationToast,
        isPhoneFrame,
        setIsPhoneFrame,

        // Admin & Working Days
        workingDays,
        setWorkingDays,
        toggleWorkingDay,
        updateWorkingHours,
        capacityConfig,
        setCapacityConfig,
        updateMaxClients,
        toggleAutoClose,

        // Booking & Approval
        bookCurrentAppointment,
        acceptAppointment,
        declineAppointment,
        pendingAppointments,
        pendingRequestsCount,

        advanceQueue,
        resetQueue,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
