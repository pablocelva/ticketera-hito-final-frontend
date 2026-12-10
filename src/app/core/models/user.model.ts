export interface User {
  id: number;
  email: string;
  fullName: string;
  role: string;
  createdAt?: string;
}

export interface AuthResponse {
  token: string;
  id?: number;
  email?: string;
  fullName?: string;
  role?: string;
}

export interface UserTicket {
  id: string;
  eventId: number;
  eventName?: string;
  eventDate?: string;
  venue?: string;
  quantity: number;
  totalPrice: number;
  status: string;
  createdAt?: string;
}
