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
  id: string | number;
  code?: string;
  eventId?: number;
  band?: string;
  eventName?: string;
  customerName?: string;
  unitPrice?: number;
  quantity?: number;
  totalPrice?: number;
  purchaseDate?: string;
  status?: string;
  createdAt?: string;
}
