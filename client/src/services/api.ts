import type { Service, Barber, Appointment, BookingFormData, LoginData, RegisterData, UpdateProfileData, AuthResponse, User, Review } from '../types/index';

import { ApiError } from '../types/index';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const TOKEN_KEY = 'barber_app_token';

// ─── Helper: request normalizado ────────────────────────────────────────────

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string;
}

/** Devuelve el JSON completo de la respuesta ({ success, data, token?, ... }). */
async function requestRaw<T>(endpoint: string, { method = 'GET', body, token }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const json = await response.json().catch(() => ({}));

  if (!response.ok) {
    if (response.status === 401 && token) {
      localStorage.removeItem(TOKEN_KEY);
    }
    throw new ApiError(json.error || `Request failed: ${response.statusText}`, response.status);
  }

  return json as T;
}

async function request<T>(endpoint: string, options?: RequestOptions): Promise<T> {
  const json = await requestRaw<{ data: T }>(endpoint, options);
  return json.data;
}

/**
 * Los datos mock solo se usan cuando el backend NO es alcanzable (error de red).
 * Cualquier respuesta HTTP del servidor (401, 403, 404, 500...) es un error real y se propaga.
 */
const isBackendDown = (error: unknown): boolean => !(error instanceof ApiError);

async function withMockFallback<T>(label: string, call: () => Promise<T>, fallback: () => T): Promise<T> {
  try {
    return await call();
  } catch (error) {
    if (!isBackendDown(error)) throw error;
    console.warn(`[API] ${label}: backend no disponible, usando datos mock`);
    return fallback();
  }
}

// ─── MOCK DATA (fallback cuando el backend no está disponible) ──────────────

const MOCK_SERVICES: Service[] = [
  {
    _id: '1',
    name: 'Corte Clásico',
    description: 'Corte tradicional con tijera y máquina, incluye lavado y peinado con productos premium de fijación.',
    price: 25,
    duration: 45,
    image: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?q=80&w=2070&auto=format&fit=crop'
  },
  {
    _id: '2',
    name: 'Arreglo de Barba Royale',
    description: 'Perfilado detallado con toalla caliente, aceites esenciales y afeitado tradicional con navaja para un acabado perfecto.',
    price: 15,
    duration: 30,
    image: 'https://images.unsplash.com/photo-1621605815971-fbc98d665033?q=80&w=2070&auto=format&fit=crop'
  },
  {
    _id: '3',
    name: 'Corte + Barba (Combo)',
    description: 'El servicio completo para el caballero moderno. Incluye hidratación facial y máxima atención al detalle.',
    price: 35,
    duration: 75,
    image: 'https://images.unsplash.com/photo-1593702295094-ada75dc4d19d?q=80&w=2070&auto=format&fit=crop'
  },
  {
    _id: '4',
    name: 'Afeitado de Cabeza',
    description: 'Afeitado a navaja para un acabado suave y duradero. Incluye masaje hidratante post-afeitado.',
    price: 20,
    duration: 40,
    image: 'https://images.unsplash.com/photo-1512690118294-700346097746?q=80&w=2070&auto=format&fit=crop'
  },
  {
    _id: '5',
    name: 'Tinte de Barba',
    description: 'Cubrimiento de canas o cambio de tono para una barba con aspecto más tupido y rejuvenecido.',
    price: 18,
    duration: 35,
    image: 'https://images.unsplash.com/photo-1585747860715-2ba37e788b70?q=80&w=2074&auto=format&fit=crop'
  },
  {
    _id: '6',
    name: 'Masaje Capilar',
    description: 'Tratamiento relajante con aceites nutritivos que estimulan el crecimiento y la salud del cuero cabelludo.',
    price: 12,
    duration: 20,
    image: 'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?q=80&w=2070&auto=format&fit=crop'
  }
];

const MOCK_BARBERS: Barber[] = [
  {
    _id: '1',
    name: 'Marco "The Blade"',
    bio: 'Maestro del degradado perfecto. Más de 10 años esculpiendo los estilos más precisos de la ciudad.',
    image: 'https://images.unsplash.com/photo-1532710093739-9470acff878f?q=80&w=2070&auto=format&fit=crop',
    specialties: ['Corte Clásico', 'Degradados'],
    isActive: true
  },
  {
    _id: '2',
    name: 'Sofia Barber',
    bio: 'Especialista en cuidado facial y diseño de barba. Transforma cualquier barba rebelde en una obra de arte.',
    image: 'https://images.unsplash.com/photo-1613483445507-68641178229b?q=80&w=2070&auto=format&fit=crop',
    specialties: ['Arreglo de Barba', 'Tratamientos Faciales'],
    isActive: true
  },
  {
    _id: '3',
    name: 'Arthur Shelby',
    bio: 'Estilo clásico británico. Especialista en cortes a tijera y afeitados tradicionales con toalla caliente.',
    image: 'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?q=80&w=2072&auto=format&fit=crop',
    specialties: ['Cortes a Tijera', 'Afeitado Tradicional'],
    isActive: true
  }
];

// ─── Servicios ──────────────────────────────────────────────────────────────

export const fetchServices = (): Promise<Service[]> =>
  withMockFallback('fetchServices', () => request<Service[]>('/services'), () => MOCK_SERVICES);

// ─── Barberos ───────────────────────────────────────────────────────────────

export const fetchBarbers = (): Promise<Barber[]> =>
  withMockFallback('fetchBarbers', () => request<Barber[]>('/barbers'), () => MOCK_BARBERS);

// ─── Citas ──────────────────────────────────────────────────────────────────

export const createAppointment = (data: BookingFormData): Promise<Appointment> =>
  request<Appointment>('/appointments', { method: 'POST', body: data });

export const requestPasswordReset = async (email: string): Promise<void> => {
  await requestRaw<unknown>('/auth/forgot-password', { method: 'POST', body: { email } });
};

export const resetPassword = async (token: string, password: string): Promise<void> => {
  await requestRaw<unknown>(`/auth/reset-password/${encodeURIComponent(token)}`, { method: 'PUT', body: { password } });
};

/** Horas (HH:MM) ya reservadas para un barbero en una fecha (YYYY-MM-DD). */
export const fetchBookedSlots = (barberId: string, date: string): Promise<string[]> =>
  withMockFallback(
    'fetchBookedSlots',
    () => request<string[]>(`/appointments/availability?barber=${encodeURIComponent(barberId)}&date=${encodeURIComponent(date)}`),
    () => [],
  );

// ─── Reseñas ────────────────────────────────────────────────────────────────

export const fetchBarberReviews = (barberId: string): Promise<Review[]> =>
  withMockFallback('fetchBarberReviews', () => request<Review[]>(`/barbers/${barberId}/reviews`), () => []);

export const createBarberReview = (token: string, barberId: string, data: { rating: number; comment: string }): Promise<Review> =>
  request<Review>(`/barbers/${barberId}/reviews`, { method: 'POST', body: data, token });

// ─── Auth ───────────────────────────────────────────────────────────────────

export const loginUser = (data: LoginData): Promise<AuthResponse> =>
  requestRaw<AuthResponse>('/auth/login', { method: 'POST', body: data });

export const registerUser = (data: RegisterData): Promise<AuthResponse> =>
  requestRaw<AuthResponse>('/auth/register', { method: 'POST', body: data });

export const fetchCurrentUser = (token: string): Promise<User> =>
  request<User>('/auth/me', { token });

export const updateProfile = (token: string, data: UpdateProfileData): Promise<User> =>
  request<User>('/auth/profile', { method: 'PUT', body: data, token });

// ─── MOCK APPOINTMENTS STORAGE ───────────────────────────────────────────────

const MOCK_APPOINTMENTS: Appointment[] = [
  {
    _id: 'app_1',
    clientName: 'Carlos Mendoza',
    clientEmail: 'carlos@example.com',
    clientPhone: '+58 412 1234567',
    barber: MOCK_BARBERS[0],
    service: MOCK_SERVICES[2], // Corte + Barba
    date: '2026-08-15',
    time: '14:00',
    status: 'confirmed',
    totalPrice: 35,
    notes: 'Preferiblemente navaja suave',
    createdAt: '2026-08-10T10:00:00Z',
  },
  {
    _id: 'app_2',
    clientName: 'Carlos Mendoza',
    clientEmail: 'carlos@example.com',
    clientPhone: '+58 412 1234567',
    barber: MOCK_BARBERS[1],
    service: MOCK_SERVICES[1], // Arreglo Barba Royale
    date: '2026-08-01',
    time: '11:30',
    status: 'completed',
    totalPrice: 15,
    createdAt: '2026-07-28T15:30:00Z',
  },
  {
    _id: 'app_3',
    clientName: 'Alejandro Rivas',
    clientEmail: 'admin@barbershop.com',
    clientPhone: '+58 424 9876543',
    barber: MOCK_BARBERS[2],
    service: MOCK_SERVICES[0], // Corte Clásico
    date: '2026-08-13',
    time: '16:00',
    status: 'pending',
    totalPrice: 25,
    createdAt: '2026-08-12T09:00:00Z',
  },
];

const MOCK_USERS: User[] = [
  { _id: 'u_1', publicId: 'uuid-1', name: 'Administrador Principal', email: 'admin@barbershop.com', phone: '+58 412 0000000', role: 'admin' },
  { _id: 'u_2', publicId: 'uuid-2', name: 'Carlos Mendoza', email: 'carlos@example.com', phone: '+58 412 1234567', role: 'customer' },
  { _id: 'u_3', publicId: 'uuid-3', name: 'Juan Pérez', email: 'juan@example.com', phone: '+58 414 7654321', role: 'customer' },
];

// ─── USER APPOINTMENTS ───────────────────────────────────────────────────────

export const fetchMyAppointments = (token: string): Promise<Appointment[]> =>
  withMockFallback('fetchMyAppointments', () => request<Appointment[]>('/appointments/my', { token }), () => MOCK_APPOINTMENTS);

export const cancelMyAppointment = (token: string, id: string): Promise<Appointment> =>
  request<Appointment>(`/appointments/${id}/cancel`, { method: 'PUT', token });

// ─── ADMIN APPOINTMENTS ──────────────────────────────────────────────────────

export const fetchAllAppointments = (token: string): Promise<Appointment[]> =>
  withMockFallback('fetchAllAppointments', () => request<Appointment[]>('/appointments', { token }), () => MOCK_APPOINTMENTS);

export const updateAppointmentStatus = (token: string, id: string, status: Appointment['status']): Promise<Appointment> =>
  request<Appointment>(`/appointments/${id}`, { method: 'PUT', body: { status }, token });

// ─── ADMIN CATALOG CRUD (SERVICES) ─────────────────────────────────────────

export const createServiceAdmin = (token: string, data: Partial<Service>): Promise<Service> =>
  request<Service>('/services', { method: 'POST', body: data, token });

export const updateServiceAdmin = (token: string, id: string, data: Partial<Service>): Promise<Service> =>
  request<Service>(`/services/${id}`, { method: 'PUT', body: data, token });

export const deleteServiceAdmin = async (token: string, id: string): Promise<void> => {
  await request<unknown>(`/services/${id}`, { method: 'DELETE', token });
};

// ─── ADMIN CATALOG CRUD (BARBERS) ──────────────────────────────────────────

export const createBarberAdmin = (token: string, data: Partial<Barber>): Promise<Barber> =>
  request<Barber>('/barbers', { method: 'POST', body: data, token });

export const updateBarberAdmin = (token: string, id: string, data: Partial<Barber>): Promise<Barber> =>
  request<Barber>(`/barbers/${id}`, { method: 'PUT', body: data, token });

export const deleteBarberAdmin = async (token: string, id: string): Promise<void> => {
  await request<unknown>(`/barbers/${id}`, { method: 'DELETE', token });
};

// ─── ADMIN USER MANAGEMENT ─────────────────────────────────────────────────

export const fetchUsersAdmin = (token: string): Promise<User[]> =>
  withMockFallback('fetchUsersAdmin', () => request<User[]>('/users', { token }), () => MOCK_USERS);

export const updateUserAdmin = (token: string, id: string, data: Partial<User>): Promise<User> =>
  request<User>(`/users/${id}`, { method: 'PUT', body: data, token });

export const deleteUserAdmin = async (token: string, id: string): Promise<void> => {
  await request<unknown>(`/users/${id}`, { method: 'DELETE', token });
};
