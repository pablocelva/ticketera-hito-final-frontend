import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, map, Observable, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app.config';
import { BookingStatus, type Booking, type CreateBookingRequest } from '../models';

const SERVICE_UNAVAILABLE_MESSAGE =
  'El servicio de reservas no está disponible en este momento. Inténtalo nuevamente más tarde.';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function parseBooking(item: unknown): Booking {
  if (!isRecord(item)) {
    throw new Error('Reserva inválida: se esperaba un objeto.');
  }
  const status =
    typeof item['status'] === 'string' &&
    Object.values(BookingStatus).includes(item['status'] as BookingStatus)
      ? (item['status'] as BookingStatus)
      : BookingStatus.PENDING;

  return {
    id: asString(item['id'], 'desconocido'),
    eventId: asString(item['eventId'], ''),
    customerName: asString(item['customerName'], ''),
    customerEmail: asString(item['customerEmail'], ''),
    quantity: asNumber(item['ticketsPurchased'] ?? item['quantity'], 0),
    unitPrice: asNumber(item['unitPrice'], 0),
    totalPrice: asNumber(item['totalPrice'], 0),
    status,
    createdAt:
      typeof item['createdAt'] === 'string' ? new Date(item['createdAt']) : new Date(),
  };
}

function buildBookingErrorMessage(status: number, serverMessage?: string): string {
  if (status === 400) {
    return 'Los datos enviados no son válidos. Revisa la información e inténtalo nuevamente.';
  }
  if (status === 404) {
    return 'El evento seleccionado ya no está disponible para reservar.';
  }
  if (status === 409 || status === 422) {
    return 'No hay entradas suficientes para el evento seleccionado.';
  }
  if (status === 502 || status === 503 || status === 504 || status === 0) {
    return SERVICE_UNAVAILABLE_MESSAGE;
  }
  if (status >= 500) {
    return 'Ocurrió un error en el servidor al procesar la reserva. Inténtalo nuevamente.';
  }
  return serverMessage ?? 'No fue posible completar la reserva. Inténtalo nuevamente.';
}

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly http = inject(HttpClient);

  createBooking(payload: CreateBookingRequest): Observable<Booking> {
    return this.http.post<unknown>(APP_CONFIG.BOOKINGS_ENDPOINT, payload).pipe(
      map((raw) => parseBooking(raw)),
      catchError((err: unknown) => {
        if (err instanceof HttpErrorResponse) {
          const serverMessage =
            isRecord(err.error) && typeof err.error['error'] === 'string'
              ? err.error['error'].trim()
              : undefined;
          return throwError(() => new Error(buildBookingErrorMessage(err.status, serverMessage)));
        }
        return throwError(() => new Error(SERVICE_UNAVAILABLE_MESSAGE));
      }),
    );
  }
}
