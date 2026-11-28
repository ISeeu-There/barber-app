import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  Appointment,
  AppointmentsTab,
  Barber,
  BarberDailyQueue,
  BarberShop,
  ClientLiveQueue,
  DailyCapacityConfig,
  DayAvailability,
  DayKey,
  DayOption,
  NotificationRecord,
  ProductOption,
  QueuePolicyType,
  ScreenType,
  ServiceOption,
  UserProfile,
  WorkingDayConfig,
} from '../types/index.ts';
import { createDayOption, getTodayDate, toDateKey } from '../utils/dateUtils.ts';
import {
  apiClient,
  ApiError,
  AuthResponseData,
  clearStoredTokens,
  connectSseStream,
  getStoredTokens,
  SseDomainEvent,
} from '../services/apiClient.ts';

interface AppContextType {
  screen: ScreenType;
  setScreen: (s: ScreenType) => void;

  // Auth & Profile
  user: UserProfile | null;
  setUser: React.Dispatch<React.SetStateAction<UserProfile | null>>;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  completeAuthSession: (data: AuthResponseData, redirectTo?: ScreenType) => Promise<void>;
  loginAndSwitch: (email: string, password: string, redirectTo?: ScreenType) => Promise<void>;
  logoutUser: () => Promise<void>;
  updateProfile: (input: { name?: string; phone?: string; avatarImage?: string | null }) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;

  // Barber Shops (Algeria Wilaya + Baladia), Barbers, Haircuts, Products & Shop Availability
  shops: BarberShop[];
  filteredShops: BarberShop[];
  selectedWilayaCode: string;
  setSelectedWilayaCode: (code: string) => void;
  selectedBaladia: string;
  setSelectedBaladia: (baladia: string) => void;
  selectedShop: BarberShop | null;
  setSelectedShop: (shop: BarberShop | null) => void;
  refreshCatalog: () => Promise<Barber[]>;

  barbers: Barber[];
  isLoadingBarbers: boolean;
  selectedBarber: Barber | null;
  setSelectedBarber: (b: Barber) => void;
  selectedService: ServiceOption | null;
  setSelectedService: (s: ServiceOption | null) => void;
  openHaircutDetails: (s: ServiceOption) => void;
  favoriteServiceIds: string[];
  toggleFavoriteService: (serviceId: string) => void;
  selectedProductIds: string[];
  toggleSelectedProduct: (productId: string) => void;
  clearSelectedProducts: () => void;
  selectedDay: DayOption;
  setSelectedDay: (d: DayOption) => void;
  availabilityMap: Record<string, DayAvailability>;
  refreshAvailability: (shopIdOverride?: string, barberIdOverride?: string) => Promise<void>;

  // Client Appointments & Live Queue
  appointments: Appointment[];
  activeTab: AppointmentsTab;
  setActiveTab: (t: AppointmentsTab) => void;
  latestConfirmedAppointment: Appointment | null;
  activeAppointmentId: string | null;
  setActiveAppointmentId: (id: string | null) => void;
  clientLiveQueue: ClientLiveQueue | null;
  isBooking: boolean;
  bookCurrentAppointment: () => Promise<void>;
  checkInAppointment: (appointmentId: string) => Promise<void>;
  cancelAppointment: (appointmentId: string, reason?: string) => Promise<void>;
  refreshMyAppointments: () => Promise<void>;
  refreshLiveQueue: (appointmentId?: string) => Promise<void>;

  // Notifications & Lock Screen Preview
  notifications: NotificationRecord[];
  latestNotificationBanner: { title: string; message: string; queueNumber?: number } | null;

  // Barber Back-Office (AdminScreen & Queue Actions & Haircuts/Products CRUD)
  boBarberId: string | null;
  setBoBarberId: (id: string | null) => void;
  boDateKey: string;
  setBoDateKey: (dk: string) => void;
  barberDailyQueue: BarberDailyQueue | null;
  refreshBarberDailyQueue: (barberId?: string, dateKey?: string) => Promise<void>;
  toggleWorkingDay: (dayKey: DayKey) => Promise<void>;
  updateWorkingHours: (dayKey: DayKey, startTime: string, endTime: string) => Promise<void>;
  updateMaxClients: (count: number) => Promise<void>;
  toggleAutoClose: () => Promise<void>;
  updateQueuePolicy: (policy: QueuePolicyType) => Promise<void>;

  createHaircut: (input: {
    name: string;
    description?: string;
    details?: string;
    imageUrl?: string;
    durationMinutes: number;
    price: number;
    productIds?: string[];
  }) => Promise<ServiceOption>;
  updateHaircut: (
    serviceId: string,
    updates: {
      name?: string;
      description?: string;
      details?: string;
      imageUrl?: string;
      durationMinutes?: number;
      price?: number;
      productIds?: string[];
      isActive?: boolean;
    }
  ) => Promise<ServiceOption>;
  deleteHaircut: (serviceId: string) => Promise<void>;

  createProduct: (input: {
    name: string;
    description?: string;
    price: number;
    imageUrl?: string;
  }) => Promise<ProductOption>;
  updateProduct: (
    productId: string,
    updates: {
      name?: string;
      description?: string;
      price?: number;
      imageUrl?: string;
      isActive?: boolean;
    }
  ) => Promise<ProductOption>;
  deleteProduct: (productId: string) => Promise<void>;

  // 7 Required Barber Queue Actions
  checkInCustomer: (appointmentId: string) => Promise<void>;
  notifyCustomer: (appointmentId: string) => Promise<void>;
  notifyNextCustomer: () => Promise<void>;
  startCustomerService: (appointmentId: string) => Promise<void>;
  completeCustomerService: (appointmentId: string) => Promise<void>;
  skipCustomer: (appointmentId: string) => Promise<void>;
  cancelCustomerBooking: (appointmentId: string, reason?: string) => Promise<void>;
  resetBarberQueue: (force?: boolean) => Promise<void>;

  // UI Overlays & Frame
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
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function getErrMessage(err: unknown, fallback: string): string {
  if (err instanceof ApiError) return err.message;
  if (err instanceof Error) return err.message;
  return fallback;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenType>('splash');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(true);

  const [shops, setShops] = useState<BarberShop[]>([]);
  const [selectedWilayaCode, setSelectedWilayaCodeState] = useState<string>('');
  const [selectedBaladia, setSelectedBaladia] = useState<string>('');
  const [selectedShop, setSelectedShopState] = useState<BarberShop | null>(null);

  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [isLoadingBarbers, setIsLoadingBarbers] = useState<boolean>(true);
  const [selectedBarber, setSelectedBarberState] = useState<Barber | null>(null);
  const [selectedService, setSelectedServiceState] = useState<ServiceOption | null>(null);
  const [favoriteServiceIds, setFavoriteServiceIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('barberly_favorite_haircuts');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedDay, setSelectedDayState] = useState<DayOption>(() => createDayOption(getTodayDate(), true));
  const [availabilityMap, setAvailabilityMap] = useState<Record<string, DayAvailability>>({});

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [activeTab, setActiveTab] = useState<AppointmentsTab>('upcoming');
  const [latestConfirmedAppointment, setLatestConfirmedAppointment] = useState<Appointment | null>(null);
  const [activeAppointmentId, setActiveAppointmentId] = useState<string | null>(null);
  const [clientLiveQueue, setClientLiveQueue] = useState<ClientLiveQueue | null>(null);
  const [isBooking, setIsBooking] = useState<boolean>(false);

  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [latestNotificationBanner, setLatestNotificationBanner] = useState<{
    title: string;
    message: string;
    queueNumber?: number;
  } | null>(null);

  const [boBarberId, setBoBarberId] = useState<string | null>(null);
  const [boDateKey, setBoDateKey] = useState<string>(() => toDateKey(getTodayDate()));
  const [barberDailyQueue, setBarberDailyQueue] = useState<BarberDailyQueue | null>(null);

  const [infoBarberModal, setInfoBarberModal] = useState<Barber | null>(null);
  const [showLockScreenNotification, setShowLockScreenNotification] = useState<boolean>(false);
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [notificationToast, setNotificationToast] = useState<string | null>(null);
  const [isPhoneFrame, setIsPhoneFrame] = useState<boolean>(true);

  const activeAppointmentIdRef = useRef<string | null>(null);
  activeAppointmentIdRef.current = activeAppointmentId;
  const boBarberIdRef = useRef<string | null>(null);
  boBarberIdRef.current = boBarberId;
  const boDateKeyRef = useRef<string>(boDateKey);
  boDateKeyRef.current = boDateKey;
  const userRef = useRef<UserProfile | null>(user);
  userRef.current = user;
  const selectedShopRef = useRef<BarberShop | null>(selectedShop);
  selectedShopRef.current = selectedShop;
  const selectedBarberRef = useRef<Barber | null>(selectedBarber);
  selectedBarberRef.current = selectedBarber;

  const filteredShops = shops.filter((shop) => {
    if (selectedWilayaCode && shop.wilayaCode !== selectedWilayaCode) return false;
    if (selectedBaladia && shop.baladia !== selectedBaladia) return false;
    return true;
  });

  const setSelectedWilayaCode = (code: string) => {
    setSelectedWilayaCodeState(code);
    setSelectedBaladia('');
  };

  // Load shops and barbers catalog from MongoDB
  const loadBarbers = useCallback(async (): Promise<Barber[]> => {
    setIsLoadingBarbers(true);
    try {
      const [barberList, shopList] = await Promise.all([
        apiClient.listBarbers(),
        apiClient.listShops().catch(() => [] as BarberShop[]),
      ]);
      setBarbers(barberList);
      setShops(shopList);

      const prevShop = selectedShopRef.current;
      const chosenShop: BarberShop | null =
        shopList.length > 0
          ? prevShop
            ? shopList.find((s) => s.id === prevShop.id) || shopList[0]
            : shopList[0]
          : null;
      setSelectedShopState(chosenShop);

      const poolBarbers: Barber[] =
        chosenShop && chosenShop.barbers.length > 0 ? chosenShop.barbers : barberList;
      if (poolBarbers.length > 0) {
        setSelectedBarberState((prev) => {
          const updated = prev
            ? poolBarbers.find((b) => b.id === prev.id) || poolBarbers[0]
            : poolBarbers[0];
          return updated;
        });
      }
      return barberList;
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Failed to load barbers.'));
      return [];
    } finally {
      setIsLoadingBarbers(false);
    }
  }, []);

  // Keep selectedShop aligned with location filters
  useEffect(() => {
    if (shops.length === 0) return;
    if (filteredShops.length === 0) {
      setSelectedShopState(null);
      setAvailabilityMap({});
      return;
    }
    setSelectedShopState((prev) => {
      if (prev && filteredShops.some((s) => s.id === prev.id)) return prev;
      return filteredShops[0];
    });
  }, [selectedWilayaCode, selectedBaladia, shops]);

  // Ensure selectedBarber stays aligned inside selectedShop when shop changes
  useEffect(() => {
    if (!selectedShop) return;
    const shopBarbers = selectedShop.barbers || [];
    if (shopBarbers.length === 0) {
      setSelectedBarberState(null);
      setSelectedServiceState(null);
      setSelectedProductIds([]);
      return;
    }
    setSelectedBarberState((prev) => {
      if (prev && shopBarbers.some((b) => b.id === prev.id)) {
        return shopBarbers.find((b) => b.id === prev.id) || shopBarbers[0];
      }
      return shopBarbers[0];
    });
  }, [selectedShop]);

  const setSelectedShop = (shop: BarberShop | null) => {
    setSelectedShopState(shop);
    setSelectedProductIds([]);
    if (shop && shop.barbers.length > 0) {
      const nextBarber = shop.barbers[0];
      setSelectedBarberState(nextBarber);
      setSelectedServiceState(nextBarber.services?.[0] || null);
    } else if (!shop) {
      setSelectedBarberState(null);
      setSelectedServiceState(null);
    }
  };

  // Ensure selected service stays aligned and clear incompatible supplements when selectedBarber updates
  useEffect(() => {
    if (!selectedBarber) {
      setSelectedServiceState(null);
      setSelectedProductIds([]);
      return;
    }
    const services = selectedBarber.services || [];
    setSelectedServiceState((prev) => {
      if (services.length === 0) return null;
      if (prev) {
        const refreshed = services.find((s) => s.id === prev.id);
        if (refreshed) return refreshed;
      }
      return services[0];
    });
    const allowedProdIds = new Set((selectedBarber.products || []).map((p) => p.id));
    setSelectedProductIds((prev) => prev.filter((id) => allowedProdIds.has(id)));
  }, [selectedBarber]);

  const setSelectedBarber = (b: Barber) => {
    setSelectedBarberState(b);
    const services = b.services || [];
    setSelectedServiceState(services.length > 0 ? services[0] : null);
    setSelectedProductIds([]);
  };

  const setSelectedService = (s: ServiceOption | null) => {
    setSelectedServiceState(s);
    if (!s) {
      setSelectedProductIds([]);
      return;
    }
    const allowedIds = new Set(s.productIds || []);
    setSelectedProductIds((prev) => prev.filter((id) => allowedIds.has(id)));
  };

  const openHaircutDetails = (service: ServiceOption) => {
    setSelectedServiceState(service);
    setSelectedProductIds([]);
    setScreen('haircut-details');
  };

  const toggleFavoriteService = (serviceId: string) => {
    setFavoriteServiceIds((prev) => {
      const next = prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId];
      try {
        localStorage.setItem('barberly_favorite_haircuts', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const toggleSelectedProduct = (productId: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  const clearSelectedProducts = () => {
    setSelectedProductIds([]);
  };

  const setSelectedDay = (day: DayOption) => {
    setSelectedDayState(day);
    const info = availabilityMap[day.dateKey];
    const currentShop = selectedShopRef.current;
    if (info?.availableBarberIds && info.availableBarberIds.length > 0 && currentShop) {
      const currBarber = selectedBarberRef.current;
      if (!currBarber || !info.availableBarberIds.includes(currBarber.id)) {
        const availBarber = currentShop.barbers.find((b) => info.availableBarberIds?.includes(b.id));
        if (availBarber) {
          setSelectedBarber(availBarber);
        }
      }
    }
  };

  // Load availability window driven by selected Barber Shop (or fallback to barber)
  const refreshAvailability = useCallback(
    async (shopIdOverride?: string, barberIdOverride?: string) => {
      const targetShopId = shopIdOverride || selectedShopRef.current?.id;
      const targetBarberId = barberIdOverride || selectedBarberRef.current?.id;
      if (!targetShopId && !targetBarberId) return;

      try {
        const todayKey = toDateKey(getTodayDate());
        const list = targetShopId
          ? await apiClient.getShopAvailability(targetShopId, todayKey, 35)
          : await apiClient.getBarberAvailability(targetBarberId!, todayKey, 35);

        const map: Record<string, DayAvailability> = {};
        for (const item of list) {
          map[item.dateKey] = item;
        }
        setAvailabilityMap(map);

        let chosenDateKey = '';
        setSelectedDayState((prevDay) => {
          const info = map[prevDay.dateKey];
          if (info && !info.isAvailable) {
            const firstAvail = list.find((d) => d.isAvailable);
            if (firstAvail) {
              chosenDateKey = firstAvail.dateKey;
              const parsed = new Date(`${firstAvail.dateKey}T12:00:00`);
              return createDayOption(parsed, true);
            }
          }
          chosenDateKey = prevDay.dateKey;
          return prevDay;
        });

        const chosenDayInfo = chosenDateKey ? map[chosenDateKey] : undefined;
        const activeShop = selectedShopRef.current;
        if (
          chosenDayInfo?.availableBarberIds &&
          chosenDayInfo.availableBarberIds.length > 0 &&
          activeShop
        ) {
          const currBarber = selectedBarberRef.current;
          if (!currBarber || !chosenDayInfo.availableBarberIds.includes(currBarber.id)) {
            const availBarber = activeShop.barbers.find((b) =>
              chosenDayInfo.availableBarberIds?.includes(b.id)
            );
            if (availBarber) {
              setSelectedBarber(availBarber);
            }
          }
        }
      } catch {
        // Non-blocking
      }
    },
    []
  );

  useEffect(() => {
    if (selectedShop?.id) {
      void refreshAvailability(selectedShop.id);
    } else if (shops.length === 0 && selectedBarber?.id) {
      void refreshAvailability(undefined, selectedBarber.id);
    }
  }, [selectedShop?.id, shops.length, refreshAvailability]);

  const refreshMyAppointments = useCallback(async () => {
    if (!getStoredTokens().accessToken) return;
    try {
      const res = await apiClient.getMyAppointments();
      setAppointments(res.items);

      // Select active live appointment automatically if none or stale
      const activeConfirmed = res.items.find(
        (a) => a.bookingStatus === 'confirmed' && a.queueStatus !== 'completed' && a.queueStatus !== 'cancelled' && a.queueStatus !== 'skipped'
      );
      if (activeConfirmed) {
        setActiveAppointmentId((prev) => {
          const stillExists = prev && res.items.some((a) => a.id === prev);
          return stillExists ? prev : activeConfirmed.id;
        });
        setLatestConfirmedAppointment((prev) => prev || activeConfirmed);
      } else if (res.items.length > 0 && !activeAppointmentIdRef.current) {
        setActiveAppointmentId(res.items[0].id);
      }
    } catch {
      // Ignore if unauthenticated
    }
  }, []);

  const refreshLiveQueue = useCallback(async (appointmentIdOverride?: string) => {
    const id = appointmentIdOverride || activeAppointmentIdRef.current;
    if (!id || !getStoredTokens().accessToken) {
      setClientLiveQueue(null);
      return;
    }
    try {
      const data = await apiClient.getClientLiveQueue(id);
      setClientLiveQueue(data);
    } catch {
      // Keep previous or null if invalid
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!getStoredTokens().accessToken) return;
    try {
      const res = await apiClient.listNotifications();
      setNotifications(res.items);
    } catch {
      // Non-blocking
    }
  }, []);

  const refreshBarberDailyQueue = useCallback(
    async (barberIdOverride?: string, dateKeyOverride?: string) => {
      const currentUser = userRef.current;
      if (!currentUser || currentUser.role !== 'barber') {
        setBarberDailyQueue(null);
        return;
      }
      const bId = barberIdOverride || boBarberIdRef.current;
      const dKey = dateKeyOverride || boDateKeyRef.current;
      if (!bId) return;
      try {
        const data = await apiClient.getBarberDailyQueue(bId, dKey);
        setBarberDailyQueue(data);
      } catch {
        // Ignore if mismatch
      }
    },
    []
  );

  // Sync BO barberId when barber user logs in
  useEffect(() => {
    if (!user || barbers.length === 0) return;
    if (user.role === 'barber') {
      const ownBarber = barbers.find((b) => b.userId === user.id);
      if (ownBarber) {
        setBoBarberId(ownBarber.id);
      }
    }
  }, [user, barbers]);

  // Fetch BO queue whenever boBarberId or boDateKey changes for barber
  useEffect(() => {
    if (user && user.role === 'barber' && boBarberId) {
      void refreshBarberDailyQueue(boBarberId, boDateKey);
    }
  }, [user, boBarberId, boDateKey, refreshBarberDailyQueue]);

  // Fetch live queue whenever activeAppointmentId changes
  useEffect(() => {
    if (user && activeAppointmentId) {
      void refreshLiveQueue(activeAppointmentId);
    }
  }, [user, activeAppointmentId, refreshLiveQueue]);

  // Hydrate initial session & barbers on mount
  useEffect(() => {
    let mounted = true;
    const bootstrap = async () => {
      const loadedBarbers = await loadBarbers();
      const { accessToken } = getStoredTokens();
      if (accessToken) {
        try {
          const me = await apiClient.getMe();
          if (!mounted) return;
          setUser(me);
          if (me.role === 'barber') {
            const own = loadedBarbers.find((b) => b.userId === me.id);
            if (own) setBoBarberId(own.id);
            setScreen((prev) => (prev === 'splash' || prev === 'auth' ? 'admin' : prev));
          } else if (me.role === 'admin') {
            setScreen((prev) => (prev === 'splash' || prev === 'auth' ? 'admin' : prev));
          }
          if (me.role === 'client') {
            await Promise.all([refreshMyAppointments(), refreshNotifications()]);
          } else {
            await refreshNotifications();
          }
        } catch {
          clearStoredTokens();
          if (mounted) setUser(null);
        }
      }
      if (mounted) setIsAuthLoading(false);
    };
    void bootstrap();
    return () => {
      mounted = false;
    };
  }, [loadBarbers, refreshMyAppointments, refreshNotifications]);

  // Connect live SSE stream whenever authenticated
  useEffect(() => {
    if (!user) return;
    const disconnect = connectSseStream((event: SseDomainEvent) => {
      if (userRef.current?.role === 'client') {
        void refreshMyAppointments();
        void refreshAvailability();
        if (activeAppointmentIdRef.current) {
          void refreshLiveQueue(activeAppointmentIdRef.current);
        }
      }
      if (userRef.current?.role === 'barber') {
        void refreshBarberDailyQueue();
      }
      void refreshNotifications();

      if (event.eventType === 'ClientNotified' && event.clientId === userRef.current?.id) {
        const qNum =
          typeof event.payload?.queueNumber === 'number' ? event.payload.queueNumber : undefined;
        setLatestNotificationBanner({
          title: "It's almost your turn!",
          message: "It's almost your turn! Please head to the barbershop.",
          queueNumber: qNum,
        });
        setShowLockScreenNotification(true);
        setNotificationToast("It's almost your turn! Please head to the barbershop.");
      } else if (event.eventType === 'ServiceStarted' && event.clientId === userRef.current?.id) {
        setLatestNotificationBanner({
          title: 'Service Started',
          message: 'Your barber is ready for you now. Please step to the chair!',
        });
        setShowLockScreenNotification(true);
        setNotificationToast('Your service has started! Please head to the chair.');
      }
    });

    return () => {
      disconnect();
    };
  }, [
    user?.id,
    refreshMyAppointments,
    refreshAvailability,
    refreshLiveQueue,
    refreshBarberDailyQueue,
    refreshNotifications,
  ]);

  const completeAuthSession = async (data: AuthResponseData, redirectTo?: ScreenType) => {
    setUser(data.user);
    const loadedBarbers = barbers.length > 0 ? barbers : await loadBarbers();
    let nextBoId = boBarberId;
    if (data.user.role === 'barber') {
      const own = loadedBarbers.find((b) => b.userId === data.user.id);
      if (own) {
        nextBoId = own.id;
        setBoBarberId(own.id);
      }
    }

    if (data.user.role === 'client') {
      await Promise.all([refreshMyAppointments(), refreshNotifications()]);
    } else {
      await refreshNotifications();
    }
    if (nextBoId && data.user.role === 'barber') {
      await refreshBarberDailyQueue(nextBoId, boDateKey);
    }

    if (data.user.role === 'barber' || data.user.role === 'admin') {
      setScreen('admin');
    } else if (redirectTo) {
      setScreen(redirectTo);
    } else {
      setScreen('home');
    }
  };

  const loginAndSwitch = async (email: string, password: string, redirectTo?: ScreenType) => {
    const res = await apiClient.login({ email, password });
    await completeAuthSession(res, redirectTo);
    setNotificationToast(`Signed in as ${res.user.name} (${res.user.role}).`);
  };

  const logoutUser = async () => {
    await apiClient.logout();
    setUser(null);
    setAppointments([]);
    setClientLiveQueue(null);
    setBarberDailyQueue(null);
    setActiveAppointmentId(null);
    setLatestConfirmedAppointment(null);
    setNotifications([]);
    setNotificationToast('Logged out cleanly.');
    setScreen('splash');
  };

  const updateProfile = async (input: {
    name?: string;
    phone?: string;
    avatarImage?: string | null;
  }) => {
    const updated = await apiClient.updateProfile(input);
    setUser(updated);
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    await apiClient.changePassword({ currentPassword, newPassword });
  };

  // Immediate Booking Creation (NO time slots, immediate confirmation, optional supplements)
  const bookCurrentAppointment = async () => {
    if (!user) {
      setNotificationToast('Please sign in first to book an appointment.');
      setScreen('auth');
      return;
    }
    if (user.role !== 'client') {
      setNotificationToast('Barbers and admins cannot book client appointments.');
      setScreen('admin');
      return;
    }
    if (!selectedBarber) {
      setNotificationToast('Please choose a barber.');
      return;
    }
    if (!selectedService) {
      setNotificationToast('Please select a haircut.');
      return;
    }

    const dayInfo = availabilityMap[selectedDay.dateKey];
    if (dayInfo && !dayInfo.isAvailable) {
      setNotificationToast(
        dayInfo.reason ||
          (dayInfo.isOffDay
            ? `${selectedShop?.name || selectedBarber.name} is closed on ${selectedDay.dayOfWeek}.`
            : `Daily capacity reached for ${selectedDay.month} ${selectedDay.dayNumber}.`)
      );
      return;
    }
    if (
      dayInfo?.availableBarberIds &&
      !dayInfo.availableBarberIds.includes(selectedBarber.id)
    ) {
      setNotificationToast(
        `${selectedBarber.name} is unavailable on ${selectedDay.month} ${selectedDay.dayNumber}. Please pick an available barber.`
      );
      return;
    }

    setIsBooking(true);
    try {
      const created = await apiClient.createBooking({
        barberId: selectedBarber.id,
        serviceId: selectedService.id,
        productIds: selectedProductIds,
        dateKey: selectedDay.dateKey,
      });

      setLatestConfirmedAppointment(created);
      setActiveAppointmentId(created.id);
      setSelectedProductIds([]);
      await Promise.all([
        refreshMyAppointments(),
        refreshAvailability(selectedShop?.id, selectedBarber.id),
        refreshLiveQueue(created.id),
      ]);
      setNotificationToast(`Confirmed! Queue Ticket #${created.queueNumber} issued.`);
      setScreen('confirmation');
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Could not complete booking.'));
    } finally {
      setIsBooking(false);
    }
  };

  const checkInAppointment = async (appointmentId: string) => {
    try {
      await apiClient.checkIn(appointmentId);
      setNotificationToast('Checked in! Your barber sees you have arrived.');
      await Promise.all([refreshMyAppointments(), refreshLiveQueue(appointmentId)]);
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Unable to check in.'));
    }
  };

  const cancelAppointment = async (appointmentId: string, reason?: string) => {
    try {
      await apiClient.cancelAppointment(appointmentId, reason);
      setNotificationToast('Booking cancelled and queue updated.');
      await Promise.all([
        refreshMyAppointments(),
        refreshAvailability(),
        refreshLiveQueue(appointmentId),
      ]);
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Unable to cancel booking.'));
    }
  };

  // Back-Office Schedule & Capacity Mutations
  const activeBoBarber = barbers.find((b) => b.id === boBarberId) || selectedBarber;

  const toggleWorkingDay = async (dayKey: DayKey) => {
    if (!activeBoBarber) return;
    const nextDays: WorkingDayConfig[] = activeBoBarber.workingDays.map((d) =>
      d.dayKey === dayKey ? { ...d, enabled: !d.enabled } : d
    );
    try {
      const updated = await apiClient.updateWorkingDays(activeBoBarber.id, nextDays);
      setBarbers((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      if (selectedBarber?.id === updated.id) setSelectedBarberState(updated);
      await refreshAvailability(selectedShop?.id, updated.id);
      const toggled = nextDays.find((d) => d.dayKey === dayKey);
      setNotificationToast(
        `${toggled?.name || dayKey} set to ${toggled?.enabled ? 'Working Day' : 'OFF (Closed)'}`
      );
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Failed to update working day.'));
    }
  };

  const updateWorkingHours = async (dayKey: DayKey, startTime: string, endTime: string) => {
    if (!activeBoBarber) return;
    const nextDays: WorkingDayConfig[] = activeBoBarber.workingDays.map((d) =>
      d.dayKey === dayKey ? { ...d, startTime, endTime } : d
    );
    try {
      const updated = await apiClient.updateWorkingDays(activeBoBarber.id, nextDays);
      setBarbers((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      if (selectedBarber?.id === updated.id) setSelectedBarberState(updated);
      setNotificationToast(`Hours updated for ${dayKey}: ${startTime} - ${endTime}`);
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Failed to update working hours.'));
    }
  };

  const updateCapacity = async (patch: Partial<DailyCapacityConfig>, successMsg: string) => {
    if (!activeBoBarber) return;
    try {
      const updated = await apiClient.updateCapacityConfig(activeBoBarber.id, patch);
      setBarbers((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
      if (selectedBarber?.id === updated.id) setSelectedBarberState(updated);
      await Promise.all([
        refreshAvailability(selectedShop?.id, updated.id),
        refreshBarberDailyQueue(updated.id),
      ]);
      setNotificationToast(successMsg);
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Failed to update capacity settings.'));
    }
  };

  const updateMaxClients = async (count: number) => {
    const clamped = Math.max(1, Math.min(100, count));
    await updateCapacity({ maxClientsPerDay: clamped }, `Daily limit set to ${clamped} clients/day`);
  };

  const toggleAutoClose = async () => {
    if (!activeBoBarber) return;
    const next = !activeBoBarber.capacityConfig.autoCloseWhenFull;
    await updateCapacity(
      { autoCloseWhenFull: next },
      `Auto-close full days ${next ? 'enabled' : 'disabled'}`
    );
  };

  const updateQueuePolicy = async (policy: QueuePolicyType) => {
    await updateCapacity({ queuePolicy: policy }, `Queue policy switched to ${policy.replace(/_/g, ' ')}`);
  };

  // Back-Office Haircuts CRUD & Barber-Scoped Products CRUD
  const createHaircut = async (input: {
    name: string;
    description?: string;
    details?: string;
    imageUrl?: string;
    durationMinutes: number;
    price: number;
    productIds?: string[];
  }): Promise<ServiceOption> => {
    if (!activeBoBarber) throw new Error('No active barber profile selected');
    const created = await apiClient.createBarberService(activeBoBarber.id, input);
    await loadBarbers();
    setNotificationToast(`Haircut "${created.name}" added.`);
    return created;
  };

  const updateHaircut = async (
    serviceId: string,
    updates: {
      name?: string;
      description?: string;
      details?: string;
      imageUrl?: string;
      durationMinutes?: number;
      price?: number;
      productIds?: string[];
      isActive?: boolean;
    }
  ): Promise<ServiceOption> => {
    if (!activeBoBarber) throw new Error('No active barber profile selected');
    const updated = await apiClient.updateBarberService(activeBoBarber.id, serviceId, updates);
    await loadBarbers();
    setNotificationToast(`Haircut "${updated.name}" updated.`);
    return updated;
  };

  const deleteHaircut = async (serviceId: string): Promise<void> => {
    if (!activeBoBarber) throw new Error('No active barber profile selected');
    await apiClient.deleteBarberService(activeBoBarber.id, serviceId);
    await loadBarbers();
    setNotificationToast('Haircut deleted.');
  };

  const createProduct = async (input: {
    name: string;
    description?: string;
    price: number;
    imageUrl?: string;
  }): Promise<ProductOption> => {
    if (!activeBoBarber) throw new Error('No active barber profile selected');
    const created = await apiClient.createBarberProduct(activeBoBarber.id, input);
    await loadBarbers();
    setNotificationToast(`Product "${created.name}" added.`);
    return created;
  };

  const updateProduct = async (
    productId: string,
    updates: {
      name?: string;
      description?: string;
      price?: number;
      imageUrl?: string;
      isActive?: boolean;
    }
  ): Promise<ProductOption> => {
    if (!activeBoBarber) throw new Error('No active barber profile selected');
    const updated = await apiClient.updateBarberProduct(activeBoBarber.id, productId, updates);
    await loadBarbers();
    setNotificationToast(`Product "${updated.name}" updated.`);
    return updated;
  };

  const deleteProduct = async (productId: string): Promise<void> => {
    if (!activeBoBarber) throw new Error('No active barber profile selected');
    await apiClient.deleteBarberProduct(activeBoBarber.id, productId);
    await loadBarbers();
    setNotificationToast('Product deleted.');
  };

  // Back-Office 7 Queue Actions
  const checkInCustomer = async (appointmentId: string) => {
    try {
      await apiClient.checkIn(appointmentId);
      setNotificationToast('Client marked as Checked In.');
      await refreshBarberDailyQueue();
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Check-in failed.'));
    }
  };

  const notifyCustomer = async (appointmentId: string) => {
    try {
      await apiClient.notifyClient(appointmentId);
      setNotificationToast('Client notified! Delivery recorded.');
      await Promise.all([refreshBarberDailyQueue(), refreshNotifications()]);
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Notification failed.'));
    }
  };

  const notifyNextCustomer = async () => {
    if (!boBarberId) return;
    try {
      const res = await apiClient.notifyNextEligible(boBarberId, boDateKey);
      setNotificationToast(`Notified #${res.queueNumber} (${res.clientName})!`);
      await Promise.all([refreshBarberDailyQueue(), refreshNotifications()]);
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'No eligible client to notify.'));
    }
  };

  const startCustomerService = async (appointmentId: string) => {
    try {
      await apiClient.startService(appointmentId);
      setNotificationToast('Service started in chair.');
      await refreshBarberDailyQueue();
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Cannot start service.'));
    }
  };

  const completeCustomerService = async (appointmentId: string) => {
    try {
      await apiClient.completeService(appointmentId);
      setNotificationToast('Service completed and queue updated.');
      await refreshBarberDailyQueue();
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Cannot complete service.'));
    }
  };

  const skipCustomer = async (appointmentId: string) => {
    try {
      await apiClient.skipClient(appointmentId);
      setNotificationToast('Client marked as no-show / skipped.');
      await Promise.all([refreshBarberDailyQueue(), refreshAvailability()]);
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Cannot skip client.'));
    }
  };

  const cancelCustomerBooking = async (appointmentId: string, reason?: string) => {
    try {
      await apiClient.cancelAppointment(appointmentId, reason);
      setNotificationToast('Booking cancelled and spot freed.');
      await Promise.all([refreshBarberDailyQueue(), refreshAvailability()]);
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Cannot cancel booking.'));
    }
  };

  const resetBarberQueue = async (force = false) => {
    if (!boBarberId) return;
    try {
      const updated = await apiClient.resetDailyQueue(boBarberId, boDateKey, force);
      setBarberDailyQueue(updated);
      setNotificationToast('Daily queue reset cleanly.');
      await refreshAvailability(boBarberId);
    } catch (err) {
      setNotificationToast(getErrMessage(err, 'Cannot reset queue while clients are active.'));
    }
  };

  return (
    <AppContext.Provider
      value={{
        screen,
        setScreen,
        user,
        setUser,
        isAuthenticated: Boolean(user),
        isAuthLoading,
        completeAuthSession,
        loginAndSwitch,
        logoutUser,
        updateProfile,
        changePassword,

        shops,
        filteredShops,
        selectedWilayaCode,
        setSelectedWilayaCode,
        selectedBaladia,
        setSelectedBaladia,
        selectedShop,
        setSelectedShop,
        refreshCatalog: loadBarbers,

        barbers,
        isLoadingBarbers,
        selectedBarber,
        setSelectedBarber,
        selectedService,
        setSelectedService,
        openHaircutDetails,
        favoriteServiceIds,
        toggleFavoriteService,
        selectedProductIds,
        toggleSelectedProduct,
        clearSelectedProducts,
        selectedDay,
        setSelectedDay,
        availabilityMap,
        refreshAvailability,

        appointments,
        activeTab,
        setActiveTab,
        latestConfirmedAppointment,
        activeAppointmentId,
        setActiveAppointmentId,
        clientLiveQueue,
        isBooking,
        bookCurrentAppointment,
        checkInAppointment,
        cancelAppointment,
        refreshMyAppointments,
        refreshLiveQueue,

        notifications,
        latestNotificationBanner,

        boBarberId,
        setBoBarberId,
        boDateKey,
        setBoDateKey,
        barberDailyQueue,
        refreshBarberDailyQueue,
        toggleWorkingDay,
        updateWorkingHours,
        updateMaxClients,
        toggleAutoClose,
        updateQueuePolicy,
        createHaircut,
        updateHaircut,
        deleteHaircut,
        createProduct,
        updateProduct,
        deleteProduct,

        checkInCustomer,
        notifyCustomer,
        notifyNextCustomer,
        startCustomerService,
        completeCustomerService,
        skipCustomer,
        cancelCustomerBooking,
        resetBarberQueue,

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
