import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { catchError, forkJoin, map, Observable, of, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app.config';
import {
  EventStatus,
  type City,
  type CreateCityPayload,
  type Event,
  type UpdateCityPayload,
  type UserTicket,
} from '../models';

export interface CreateEventPayload {
  cityId: number;
  name: string;
  venue: string;
  capacity: number;
  artist: string;
  eventDate: string;
  eventTime: string;
  price: number;
  imageUrl: string;
  featured: boolean;
  status: EventStatus;
}

export type UpdateEventPayload = Omit<CreateEventPayload, 'cityId'>;

export class AdminRequestError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.trim() !== '' ? value : fallback;
}

function asNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asEventStatus(value: unknown): EventStatus {
  return typeof value === 'string' &&
    Object.values(EventStatus).includes(value as EventStatus)
    ? (value as EventStatus)
    : EventStatus.SCHEDULED;
}

export function parseCity(item: unknown): City {
  if (!isRecord(item)) {
    throw new Error('Entrada de ciudad inválida: se esperaba un objeto.');
  }
  return {
    id: typeof item['id'] === 'number' ? item['id'] : Number(item['id'] ?? 0),
    code: typeof item['code'] === 'string' ? item['code'] : '',
    name: typeof item['name'] === 'string' ? item['name'] : '',
  };
}

export function parseEvent(
  item: unknown,
  cityNames: ReadonlyMap<number, string> = new Map(),
): Event {
  if (!isRecord(item)) {
    throw new Error('Entrada de evento inválida: se esperaba un objeto.');
  }
  const cityId = asNumber(item['cityId'], Number.NaN);
  const cityName = Number.isNaN(cityId)
    ? 'Ciudad por confirmar'
    : (cityNames.get(cityId) ?? String(cityId));
  const eventDateValue = asString(item['eventDate'], '');
  const imageUrl = asString(item['imageUrl'], '');

  const slug = asString(item['slug'], '');
  return {
    id: asNumber(item['id'], 0),
    code: asString(item['code'], ''),
    slug: slug !== '' ? slug : undefined,
    cityId: Number.isNaN(cityId) ? 0 : cityId,
    cityName,
    name: asString(item['name'], 'Evento sin título'),
    venue: asString(item['venue'], 'Sede por confirmar'),
    capacity: asNumber(item['capacity'], 0),
    ticketsSold: asNumber(item['ticketsSold'], 0),
    artist: asString(item['artist'], 'Artista por confirmar'),
    eventDate: eventDateValue !== '' ? new Date(eventDateValue) : new Date(),
    eventTime: asString(item['eventTime'], 'Por confirmar'),
    price: asNumber(item['price'], 0),
    imageUrl: imageUrl !== '' ? imageUrl : undefined,
    featured: asBoolean(item['featured'], false),
    status: asEventStatus(item['status']),
  };
}

function mapAdminHttpError(err: unknown): Observable<never> {
  if (err instanceof HttpErrorResponse) {
    const serverMessage =
      isRecord(err.error) && typeof err.error['message'] === 'string'
        ? err.error['message']
        : undefined;
    return throwError(
      () => new AdminRequestError(err.status, buildAdminErrorMessage(err.status, serverMessage)),
    );
  }
  return throwError(
    () => new AdminRequestError(0, 'No fue posible completar la operación. Inténtalo nuevamente.'),
  );
}

function buildAdminErrorMessage(status: number, serverMessage?: string): string {
  if (status === 400) {
    return 'Los datos del evento no son válidos. Revisa los campos e inténtalo de nuevo.';
  }
  if (status === 401 || status === 403) {
    return 'Las credenciales de administrador no son válidas.';
  }
  if (status === 404) {
    return 'El evento solicitado no existe.';
  }
  if (status === 409) {
    return 'No se puede completar la acción: el evento tiene entradas vendidas.';
  }
  if (status === 422) {
    return 'No se pudo completar la acción por una regla de negocio.';
  }
  if (status >= 500) {
    return 'Ocurrió un error en el servidor al procesar la solicitud.';
  }
  return serverMessage ?? 'No fue posible completar la operación. Inténtalo nuevamente.';
}

@Injectable({ providedIn: 'root' })
export class EventService {
  private readonly http = inject(HttpClient);

  getAllEvents(): Observable<Event[]> {
    const events$ = this.http.get<unknown[]>(APP_CONFIG.EVENTS_ENDPOINT);
    const cities$ = this.http.get<unknown[]>(APP_CONFIG.CITIES_ENDPOINT).pipe(
      catchError(() => of([] as unknown[])),
    );

    return forkJoin([events$, cities$]).pipe(
      map(([rawEvents, rawCities]) => {
        if (!Array.isArray(rawEvents)) {
          throw new Error(
            'La respuesta de eventos no tiene un formato válido (se esperaba un array).',
          );
        }
        const cityNames = new Map<number, string>();
        if (Array.isArray(rawCities)) {
          for (const item of rawCities) {
            if (!isRecord(item)) continue;
            const id = Number(item['id']);
            const name = asString(item['name'], '');
            if (Number.isFinite(id) && name !== '') {
              cityNames.set(id, name);
            }
          }
        }
        return rawEvents.map((item) => parseEvent(item, cityNames));
      }),
    );
  }

  getEventBySlug(slug: string): Observable<Event> {
    const event$ = this.http.get<unknown>(`${APP_CONFIG.EVENTS_ENDPOINT}/slug/${encodeURIComponent(slug)}`);
    const cities$ = this.http.get<unknown[]>(APP_CONFIG.CITIES_ENDPOINT).pipe(
      catchError(() => of([] as unknown[])),
    );

    return forkJoin([event$, cities$]).pipe(
      map(([rawEvent, rawCities]) => {
        const cityNames = new Map<number, string>();
        if (Array.isArray(rawCities)) {
          for (const item of rawCities) {
            if (!isRecord(item)) continue;
            const cid = Number(item['id']);
            const name = asString(item['name'], '');
            if (Number.isFinite(cid) && name !== '') {
              cityNames.set(cid, name);
            }
          }
        }
        return parseEvent(rawEvent, cityNames);
      }),
    );
  }

  getEventById(id: number): Observable<Event> {
    const event$ = this.http.get<unknown>(`${APP_CONFIG.EVENTS_ENDPOINT}/${id}`);
    const cities$ = this.http.get<unknown[]>(APP_CONFIG.CITIES_ENDPOINT).pipe(
      catchError(() => of([] as unknown[])),
    );

    return forkJoin([event$, cities$]).pipe(
      map(([rawEvent, rawCities]) => {
        const cityNames = new Map<number, string>();
        if (Array.isArray(rawCities)) {
          for (const item of rawCities) {
            if (!isRecord(item)) continue;
            const cid = Number(item['id']);
            const name = asString(item['name'], '');
            if (Number.isFinite(cid) && name !== '') {
              cityNames.set(cid, name);
            }
          }
        }
        return parseEvent(rawEvent, cityNames);
      }),
    );
  }

  createEvent(payload: CreateEventPayload): Observable<Event> {
    return this.http.post<unknown>(APP_CONFIG.EVENTS_ENDPOINT, payload).pipe(
      map((raw) => parseEvent(raw)),
      catchError(mapAdminHttpError),
    );
  }

  updateEvent(id: number, payload: UpdateEventPayload): Observable<Event> {
    return this.http.put<unknown>(`${APP_CONFIG.EVENTS_ENDPOINT}/${id}`, payload).pipe(
      map((raw) => parseEvent(raw)),
      catchError(mapAdminHttpError),
    );
  }

  deleteEvent(id: number): Observable<void> {
    return this.http
      .delete<void>(`${APP_CONFIG.EVENTS_ENDPOINT}/${id}`)
      .pipe(catchError(mapAdminHttpError));
  }

  getAllCities(): Observable<City[]> {
    return this.http.get<unknown[]>(APP_CONFIG.CITIES_ENDPOINT).pipe(
      map((raw) => {
        if (!Array.isArray(raw)) {
          throw new Error(
            'La respuesta de ciudades no tiene un formato válido (se esperaba un array).',
          );
        }
        return raw.map((item) => parseCity(item));
      }),
    );
  }

  createCity(payload: CreateCityPayload): Observable<City> {
    return this.http.post<unknown>(APP_CONFIG.CITIES_ENDPOINT, payload).pipe(
      map((raw) => parseCity(raw)),
      catchError(mapAdminHttpError),
    );
  }

  updateCity(id: number, payload: UpdateCityPayload): Observable<City> {
    return this.http.put<unknown>(`${APP_CONFIG.CITIES_ENDPOINT}/${id}`, payload).pipe(
      map((raw) => parseCity(raw)),
      catchError(mapAdminHttpError),
    );
  }

  deleteCity(id: number): Observable<void> {
    return this.http
      .delete<void>(`${APP_CONFIG.CITIES_ENDPOINT}/${id}`)
      .pipe(catchError(mapAdminHttpError));
  }

  getMyTickets(): Observable<UserTicket[]> {
    const endpoint = APP_CONFIG.BOOKINGS_ENDPOINT.replace('/orders', '/users/me/tickets');
    return this.http.get<UserTicket[]>(endpoint).pipe(
      map((data) => (Array.isArray(data) ? data : [])),
      catchError(() => of([])),
    );
  }

  getEventTickets(eventId: number): Observable<UserTicket[]> {
    return this.http.get<UserTicket[]>(`${APP_CONFIG.EVENTS_ENDPOINT}/${eventId}/tickets`).pipe(
      map((data) => (Array.isArray(data) ? data : [])),
      catchError(() => of([])),
    );
  }

  getFeaturedEvent(events: Event[]): Event | null {
    if (events.length === 0) return null;
    return events.find((e) => e.featured) ?? events[0];
  }
}
