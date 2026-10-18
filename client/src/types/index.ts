export interface Service {
  _id: string;
  name: string;
  description: string;
  price: number;
  duration: number;
  image?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Barber {
  _id: string;
  name: string;
  bio: string;
  image: string;
  specialties?: (Service | string)[];
  isActive: boolean;
  /** Average review rating (1-5), null when the barber has no reviews yet */
  rating?: number | null;
  reviewCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface User {
  _id: string;
  publicId?: string;
  name: string;
  email: string;
  phone?: string;
  role: 'customer' | 'admin';
}

// ─── Auth Types ─────────────────────────────────────────────────────────────

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  phone?: string;
}

export interface UpdateProfileData {
  name?: string;
  phone?: string;
}


export interface AuthResponse {
  success: boolean;
  data: User;
  token: string;
}

export interface Appointment {
  _id: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  barber: Barber | string;
  service: Service | string;
  date: string;
  time: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  totalPrice?: number;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Review {
  _id: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface BookingFormData {
  name: string;
  email: string;
  phone: string;
  date: string;
  time: string;
  service: string;
  barber: string;
}

export interface BookingInitialData {
  serviceId?: string;
  serviceName?: string;
  barberId?: string;
  barberName?: string;
  price?: number;
}

// --- API Response Types ---

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  count?: number;
}

export class ApiError extends Error {
  status: number;
  
  constructor(message: string, status: number = 500) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}
