import React, { createContext, useContext, useState } from 'react';
import {
  ScreenType,
  AppointmentsTab,
  Barber,
  DayOption,
  Appointment,
  QueueEntry,
  UserProfile,
} from '../types/index.ts';
import {
  BARBERS,
  DAYS_LIST,
  INITIAL_APPOINTMENTS,
  INITIAL_QUEUE,
  INITIAL_USER,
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
  bookCurrentAppointment: () => void;
  advanceQueue: () => void;
  resetQueue: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenType>('splash');
  const [selectedBarber, setSelectedBarber] = useState<Barber>(BARBERS[0]); // Yassine by default
  const [selectedDay, setSelectedDay] = useState<DayOption>(DAYS_LIST[2]); // WED 15 by default
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>('10:00'); // 10:00 by default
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

  const bookCurrentAppointment = () => {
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
      queuePosition: 3,
      status: 'upcoming',
    };

    setAppointments((prev) => [newApt, ...prev.filter((a) => a.id !== 'apt_101')]);
    setLatestConfirmedAppointment(newApt);
    setScreen('confirmation');
  };

  const advanceQueue = () => {
    setQueueList((prev) => {
      // Find current in-service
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
          setNotificationToast('Queue advanced: Chair updated.');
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
        bookCurrentAppointment,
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
