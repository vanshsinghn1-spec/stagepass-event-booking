import {
  AuthResponse,
  BookingItem,
  BookingWithEvent,
  EventFormPayload,
  EventItem,
  EventSearchFilters
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, options: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new ApiError(data.error ?? 'Request failed', response.status);
  }

  return data as T;
}

export const authApi = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },
  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
};

export const eventsApi = {
  listUpcoming(token: string): Promise<EventItem[]> {
    return request<EventItem[]>('/events', {}, token);
  },

  search(token: string, filters: EventSearchFilters): Promise<EventItem[]> {
    const params = new URLSearchParams();
    if (filters.name?.trim()) params.set('name', filters.name.trim());
    if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
    if (filters.category?.trim()) params.set('category', filters.category.trim());
    if (filters.startDate) params.set('startDate', new Date(`${filters.startDate}T00:00:00`).toISOString());
    if (filters.endDate) params.set('endDate', new Date(`${filters.endDate}T23:59:59.999`).toISOString());
    if (filters.minPrice !== undefined && filters.minPrice !== '') params.set('minPrice', filters.minPrice);
    if (filters.maxPrice !== undefined && filters.maxPrice !== '') params.set('maxPrice', filters.maxPrice);

    const qs = params.toString();
    return request<EventItem[]>(`/events/search${qs ? `?${qs}` : ''}`, {}, token);
  },

  create(token: string, payload: EventFormPayload): Promise<EventItem> {
    return request<EventItem>(
      '/events',
      { method: 'POST', body: JSON.stringify(payload) },
      token
    );
  },

  update(token: string, id: string, payload: Partial<EventFormPayload>): Promise<EventItem> {
    return request<EventItem>(
      `/events/${id}`,
      { method: 'PUT', body: JSON.stringify(payload) },
      token
    );
  },

  remove(token: string, id: string): Promise<void> {
    return request<void>(`/events/${id}`, { method: 'DELETE' }, token);
  },

  addSeats(token: string, id: string, seats: number): Promise<EventItem> {
    return request<EventItem>(
      `/events/${id}/add-seats`,
      { method: 'POST', body: JSON.stringify({ seats }) },
      token
    );
  },

  book(token: string, id: string, tickets: number): Promise<BookingItem> {
    return request<BookingItem>(
      `/events/${id}/book`,
      { method: 'POST', body: JSON.stringify({ tickets }) },
      token
    );
  }
};

export const bookingsApi = {
  myBookings(token: string): Promise<BookingWithEvent[]> {
    return request<BookingWithEvent[]>('/bookings/me', {}, token);
  },

  cancel(token: string, bookingId: string): Promise<BookingItem> {
    return request<BookingItem>(`/bookings/${bookingId}/cancel`, { method: 'POST' }, token);
  }
};
