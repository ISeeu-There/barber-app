import {
  AdminBarberGroup,
  AdminBarberItem,
  Appointment,
  Barber,
  BarberDailyQueue,
  BarberShop,
  ClientLiveQueue,
  DailyCapacityConfig,
  DayAvailability,
  NotificationRecord,
  ProductOption,
  ServiceOption,
  UserProfile,
  WorkingDayConfig,
} from '../types/index.ts';

const ACCESS_TOKEN_KEY = 'barberly_access_token';
const REFRESH_TOKEN_KEY = 'barberly_refresh_token';

export class ApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function getStoredTokens(): { accessToken: string | null; refreshToken: string | null } {
  try {
    return {
      accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
      refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
    };
  } catch {
    return { accessToken: null, refreshToken: null };
  }
}

export function setStoredTokens(accessToken: string | null, refreshToken: string | null): void {
  try {
    if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    else localStorage.removeItem(ACCESS_TOKEN_KEY);

    if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    else localStorage.removeItem(REFRESH_TOKEN_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

export function clearStoredTokens(): void {
  setStoredTokens(null, null);
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const { refreshToken } = getStoredTokens();
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(refreshToken ? { refreshToken } : {}),
      });
      if (!res.ok) {
        clearStoredTokens();
        return null;
      }
      const json = await res.json();
      const newAccess = json?.data?.accessToken as string | undefined;
      const newRefresh = json?.data?.refreshToken as string | undefined;
      if (newAccess) {
        setStoredTokens(newAccess, newRefresh || refreshToken);
        return newAccess;
      }
      clearStoredTokens();
      return null;
    } catch {
      clearStoredTokens();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit & { skipAuthRetry?: boolean } = {}
): Promise<T> {
  const { accessToken } = getStoredTokens();
  const headers = new Headers(options.headers || {});
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`/api${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (res.status === 401 && !options.skipAuthRetry && !path.startsWith('/auth/')) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      headers.set('Authorization', `Bearer ${newAccess}`);
      const retryRes = await fetch(`/api${path}`, {
        ...options,
        credentials: 'include',
        headers,
      });
      const retryBody = await retryRes.json().catch(() => ({}));
      if (!retryRes.ok) {
        throw new ApiError(
          retryBody?.error?.message || retryBody?.message || 'Request failed',
          retryRes.status,
          retryBody?.error?.code,
          retryBody?.error?.details
        );
      }
      return retryBody.data as T;
    }
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(
      body?.error?.message || body?.message || 'Request failed',
      res.status,
      body?.error?.code,
      body?.error?.details
    );
  }

  return (body.data !== undefined ? body.data : body) as T;
}

export interface AuthResponseData {
  user: UserProfile;
  accessToken: string;
  refreshToken: string;
}

export interface RegisterResponseData {
  requiresOtp: boolean;
  email?: string;
  expiresInSeconds?: number;
  devOtpCode?: string;
  user?: UserProfile;
  accessToken?: string;
  refreshToken?: string;
}

export const apiClient = {
  // Auth
  async register(input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
  }): Promise<RegisterResponseData> {
    const data = await apiRequest<RegisterResponseData>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuthRetry: true,
    });
    if (!data.requiresOtp && data.accessToken && data.refreshToken) {
      setStoredTokens(data.accessToken, data.refreshToken);
    }
    return data;
  },

  async verifyOtp(input: { email: string; code: string }): Promise<AuthResponseData> {
    const data = await apiRequest<AuthResponseData>('/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuthRetry: true,
    });
    setStoredTokens(data.accessToken, data.refreshToken);
    return data;
  },

  async resendOtp(email: string): Promise<RegisterResponseData> {
    return apiRequest<RegisterResponseData>('/auth/resend-otp', {
      method: 'POST',
      body: JSON.stringify({ email }),
      skipAuthRetry: true,
    });
  },

  async login(input: { email: string; password: string }): Promise<AuthResponseData> {
    const data = await apiRequest<AuthResponseData>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
      skipAuthRetry: true,
    });
    setStoredTokens(data.accessToken, data.refreshToken);
    return data;
  },

  async logout(): Promise<void> {
    const { refreshToken } = getStoredTokens();
    try {
      await apiRequest('/auth/logout', {
        method: 'POST',
        body: JSON.stringify({ refreshToken }),
        skipAuthRetry: true,
      });
    } finally {
      clearStoredTokens();
    }
  },

  async getMe(): Promise<UserProfile> {
    return apiRequest<UserProfile>('/auth/me');
  },

  // Users
  async updateProfile(input: {
    name?: string;
    phone?: string;
    avatarImage?: string | null;
  }): Promise<UserProfile> {
    return apiRequest<UserProfile>('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  async changePassword(input: { currentPassword: string; newPassword: string }): Promise<void> {
    await apiRequest('/users/me/password', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  // Barbers & Barber Shops
  async listShops(wilayaCode?: string, baladia?: string): Promise<BarberShop[]> {
    const params = new URLSearchParams();
    if (wilayaCode) params.set('wilayaCode', wilayaCode);
    if (baladia) params.set('baladia', baladia);
    const qs = params.toString();
    return apiRequest<BarberShop[]>(`/shops${qs ? `?${qs}` : ''}`);
  },

  async getShopAvailability(
    shopId: string,
    from?: string,
    days = 35
  ): Promise<DayAvailability[]> {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    params.set('days', String(days));
    return apiRequest<DayAvailability[]>(`/shops/${shopId}/availability?${params.toString()}`);
  },

  async listBarbers(): Promise<Barber[]> {
    return apiRequest<Barber[]>('/barbers');
  },

  async getBarberAvailability(barberId: string, from?: string, days = 30): Promise<DayAvailability[]> {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    params.set('days', String(days));
    return apiRequest<DayAvailability[]>(`/barbers/${barberId}/availability?${params.toString()}`);
  },

  async getBarberServices(barberId: string): Promise<ServiceOption[]> {
    return apiRequest<ServiceOption[]>(`/barbers/${barberId}/services`);
  },

  async createBarberService(
    barberId: string,
    input: {
      name: string;
      description?: string;
      details?: string;
      imageUrl?: string;
      durationMinutes: number;
      price: number;
      productIds?: string[];
    }
  ): Promise<ServiceOption> {
    return apiRequest<ServiceOption>(`/barbers/${barberId}/services`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateBarberService(
    barberId: string,
    serviceId: string,
    input: {
      name?: string;
      description?: string;
      details?: string;
      imageUrl?: string;
      durationMinutes?: number;
      price?: number;
      productIds?: string[];
      isActive?: boolean;
    }
  ): Promise<ServiceOption> {
    return apiRequest<ServiceOption>(`/barbers/${barberId}/services/${serviceId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  async deleteBarberService(barberId: string, serviceId: string): Promise<{ id: string; deleted: boolean }> {
    return apiRequest(`/barbers/${barberId}/services/${serviceId}`, {
      method: 'DELETE',
    });
  },

  async getBarberProducts(barberId: string): Promise<ProductOption[]> {
    return apiRequest<ProductOption[]>(`/barbers/${barberId}/products`);
  },

  async createBarberProduct(
    barberId: string,
    input: {
      name: string;
      description?: string;
      price: number;
      imageUrl?: string;
    }
  ): Promise<ProductOption> {
    return apiRequest<ProductOption>(`/barbers/${barberId}/products`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async updateBarberProduct(
    barberId: string,
    productId: string,
    input: {
      name?: string;
      description?: string;
      price?: number;
      imageUrl?: string;
      isActive?: boolean;
    }
  ): Promise<ProductOption> {
    return apiRequest<ProductOption>(`/barbers/${barberId}/products/${productId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  async deleteBarberProduct(barberId: string, productId: string): Promise<{ id: string; deleted: boolean }> {
    return apiRequest(`/barbers/${barberId}/products/${productId}`, {
      method: 'DELETE',
    });
  },

  async updateWorkingDays(barberId: string, workingDays: WorkingDayConfig[]): Promise<Barber> {
    return apiRequest<Barber>(`/barbers/${barberId}/working-days`, {
      method: 'PATCH',
      body: JSON.stringify({ workingDays }),
    });
  },

  async updateCapacityConfig(
    barberId: string,
    config: Partial<DailyCapacityConfig>
  ): Promise<Barber> {
    return apiRequest<Barber>(`/barbers/${barberId}/capacity`, {
      method: 'PATCH',
      body: JSON.stringify(config),
    });
  },

  async getBarberDailyQueue(barberId: string, dateKey?: string): Promise<BarberDailyQueue> {
    const q = dateKey ? `?dateKey=${encodeURIComponent(dateKey)}` : '';
    return apiRequest<BarberDailyQueue>(`/barbers/${barberId}/queue${q}`);
  },

  async notifyNextEligible(
    barberId: string,
    dateKey?: string
  ): Promise<{ appointmentId: string; queueNumber: number; clientName: string; notifiedAt: string }> {
    return apiRequest(`/barbers/${barberId}/queue/notify-next`, {
      method: 'POST',
      body: JSON.stringify(dateKey ? { dateKey } : {}),
    });
  },

  async resetDailyQueue(barberId: string, dateKey?: string, force = false): Promise<BarberDailyQueue> {
    return apiRequest<BarberDailyQueue>(`/barbers/${barberId}/queue/reset`, {
      method: 'POST',
      body: JSON.stringify({ dateKey, confirmReset: true, force }),
    });
  },

  // Appointments
  async createBooking(input: {
    barberId: string;
    serviceId: string;
    productIds?: string[];
    dateKey: string;
    idempotencyKey?: string;
  }): Promise<Appointment> {
    const idemp =
      input.idempotencyKey ||
      (typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `bk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
    return apiRequest<Appointment>('/appointments', {
      method: 'POST',
      headers: { 'Idempotency-Key': idemp },
      body: JSON.stringify({
        barberId: input.barberId,
        serviceId: input.serviceId,
        ...(input.productIds && input.productIds.length > 0 ? { productIds: input.productIds } : {}),
        dateKey: input.dateKey,
        idempotencyKey: idemp,
      }),
    });
  },

  async getMyAppointments(): Promise<{
    items: Appointment[];
    total: number;
    page: number;
    limit: number;
  }> {
    return apiRequest('/appointments/me?limit=50');
  },

  async cancelAppointment(appointmentId: string, reason?: string): Promise<Appointment> {
    return apiRequest<Appointment>(`/appointments/${appointmentId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(reason ? { reason } : {}),
    });
  },

  // Queue Operations
  async getClientLiveQueue(appointmentId: string): Promise<ClientLiveQueue> {
    return apiRequest<ClientLiveQueue>(`/queue/${appointmentId}`);
  },

  async checkIn(appointmentId: string): Promise<{ appointmentId: string; checkInStatus: string; checkedInAt: string }> {
    return apiRequest(`/queue/${appointmentId}/check-in`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  async notifyClient(
    appointmentId: string
  ): Promise<{ appointmentId: string; queueStatus: string; notifiedAt: string; notificationDeliveryStatus: string }> {
    const idemp =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `ntf_${Date.now()}_${appointmentId}`;
    return apiRequest(`/queue/${appointmentId}/notify`, {
      method: 'POST',
      headers: { 'Idempotency-Key': idemp },
      body: JSON.stringify({}),
    });
  },

  async startService(appointmentId: string): Promise<{ appointmentId: string; queueStatus: string; startedAt: string }> {
    return apiRequest(`/queue/${appointmentId}/start`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  async completeService(appointmentId: string): Promise<{ appointmentId: string; bookingStatus: string; queueStatus: string; completedAt: string }> {
    return apiRequest(`/queue/${appointmentId}/complete`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  async skipClient(appointmentId: string): Promise<{ appointmentId: string; bookingStatus: string; queueStatus: string; skippedAt: string }> {
    return apiRequest(`/queue/${appointmentId}/skip`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  // Notifications
  async listNotifications(): Promise<{
    items: NotificationRecord[];
    total: number;
    page: number;
    limit: number;
  }> {
    return apiRequest('/notifications/me?limit=20');
  },

  async markNotificationRead(id: string): Promise<NotificationRecord> {
    return apiRequest<NotificationRecord>(`/notifications/${id}/read`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  // Admin: Barbers & Groups (Sessions) Management
  async adminListBarbers(): Promise<AdminBarberItem[]> {
    return apiRequest<AdminBarberItem[]>('/admin/barbers');
  },

  async adminCreateBarber(input: {
    name: string;
    email: string;
    password: string;
    phone?: string;
    roleTitle?: string;
    chairNumber?: number;
    maxClientsPerDay?: number;
    specialties?: string[];
    groupId?: string;
  }): Promise<AdminBarberItem> {
    return apiRequest<AdminBarberItem>('/admin/barbers', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async adminUpdateBarberStatus(
    barberId: string,
    isActive: boolean
  ): Promise<{ barberId: string; isActive: boolean }> {
    return apiRequest(`/admin/barbers/${barberId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    });
  },

  async adminListGroups(): Promise<AdminBarberGroup[]> {
    return apiRequest<AdminBarberGroup[]>('/admin/shops');
  },

  async adminCreateGroup(input: {
    name: string;
    description?: string;
    wilayaCode?: string;
    baladia?: string;
    barberIds?: string[];
  }): Promise<AdminBarberGroup> {
    return apiRequest<AdminBarberGroup>('/admin/shops', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  async adminUpdateGroup(
    groupId: string,
    input: {
      name?: string;
      description?: string;
      wilayaCode?: string;
      baladia?: string;
      isActive?: boolean;
      barberIds?: string[];
    }
  ): Promise<AdminBarberGroup> {
    return apiRequest<AdminBarberGroup>(`/admin/shops/${groupId}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  },

  async adminDeleteGroup(groupId: string): Promise<{ id: string; deleted: boolean }> {
    return apiRequest(`/admin/shops/${groupId}`, {
      method: 'DELETE',
    });
  },
};

export interface SseDomainEvent {
  eventId: string;
  eventType: string;
  aggregateType: string;
  aggregateId: string;
  barberId?: string;
  clientId?: string;
  dateKey?: string;
  occurredAt: string;
  payload: Record<string, unknown>;
}

const SSE_EVENT_TYPES = [
  'BookingCreated',
  'BookingCancelled',
  'ClientCheckedIn',
  'ClientNotified',
  'ServiceStarted',
  'ServiceCompleted',
  'ClientSkipped',
  'QueueAdvanced',
  'QueueReset',
];

export function connectSseStream(
  onDomainEvent: (event: SseDomainEvent) => void,
  onError?: () => void
): () => void {
  const { accessToken } = getStoredTokens();
  if (!accessToken) {
    return () => undefined;
  }

  const es = new EventSource(`/api/events/stream?access_token=${encodeURIComponent(accessToken)}`);

  for (const eventType of SSE_EVENT_TYPES) {
    es.addEventListener(eventType, (evt) => {
      try {
        const parsed = JSON.parse((evt as MessageEvent).data) as SseDomainEvent;
        onDomainEvent(parsed);
      } catch {
        // Ignore malformed frame
      }
    });
  }

  es.onerror = () => {
    onError?.();
  };

  return () => {
    es.close();
  };
}
