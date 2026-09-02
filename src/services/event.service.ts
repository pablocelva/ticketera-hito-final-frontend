import { type Event, EventStatus } from '../models';
import { type City, type CreateCityPayload, type UpdateCityPayload } from '../models';
import { APP_CONFIG } from '../config/app.config';
import { parseJsonResponse } from '../utils/http.utils';
import { AdminAuthService, AuthService } from './auth.service';

function isEventRecord(value: unknown): value is Record<string, unknown> {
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

function asCityName(
  item: Record<string, unknown>,
  cityNames: ReadonlyMap<number, string>,
): string {
  const cityId = asNumber(item.cityId, Number.NaN);
  if (Number.isNaN(cityId)) {
    return 'Ciudad por confirmar';
  }
  return cityNames.get(cityId) ?? String(cityId);
}

export function parseCity(item: unknown): City {
  if (typeof item !== 'object' || item === null) {
    throw new Error('Entrada de ciudad inválida: se esperaba un objeto.');
  }
  const record = item as Record<string, unknown>;
  return {
    id: typeof record.id === 'number' ? record.id : Number(record.id ?? 0),
    code: typeof record.code === 'string' ? record.code : '',
    name: typeof record.name === 'string' ? record.name : '',
  };
}

export function parseEvent(
  item: unknown,
  cityNames: ReadonlyMap<number, string> = new Map(),
): Event {
  if (!isEventRecord(item)) {
    throw new Error('Entrada de evento inválida: se esperaba un objeto.');
  }
  const id = asNumber(item.id, 0);
  const cityId = asNumber(item.cityId, 0);
  const eventDateValue = asString(item.eventDate, '');
  return {
    id,
    code: asString(item.code, ''),
    cityId,
    cityName: asCityName(item, cityNames),
    name: asString(item.name, 'Evento sin título'),
    venue: asString(item.venue, 'Sede por confirmar'),
    capacity: asNumber(item.capacity, 0),
    ticketsSold: asNumber(item.ticketsSold, 0),
    artist: asString(item.artist, 'Artista por confirmar'),
    eventDate: eventDateValue !== '' ? new Date(eventDateValue) : new Date(),
    eventTime: asString(item.eventTime, 'Por confirmar'),
    price: asNumber(item.price, 0),
    imageUrl:
      asString(item.imageUrl, '') !== ''
        ? asString(item.imageUrl, '')
        : undefined,
    featured: asBoolean(item.featured, false),
    status: asEventStatus(item.status),
  };
}

export class EventService {
  static async getAllEvents(): Promise<Event[]> {
    const [eventsResponse, citiesResponse] = await Promise.all([
      fetch(APP_CONFIG.EVENTS_ENDPOINT),
      fetch(APP_CONFIG.CITIES_ENDPOINT),
    ]);
    if (!eventsResponse.ok) {
      throw new Error(
        `Error HTTP al obtener los eventos: status ${eventsResponse.status} (${eventsResponse.statusText})`,
      );
    }
    const cityNames = await EventService.parseCityNames(citiesResponse);
    const rawData: unknown = await parseJsonResponse(
      eventsResponse,
      'El servidor no respondió con un formato válido.',
    );
    if (!Array.isArray(rawData)) {
      throw new Error(
        'La respuesta de eventos no tiene un formato válido (se esperaba un array).',
      );
    }
    return rawData.map((item: unknown) => parseEvent(item, cityNames));
  }

  static async parseCityNames(
    response: Response,
  ): Promise<ReadonlyMap<number, string>> {
    if (!response.ok) {
      return new Map();
    }
    let rawData: unknown;
    try {
      rawData = await response.json();
    } catch {
      return new Map();
    }
    if (!Array.isArray(rawData)) {
      return new Map();
    }
    const cityNames = new Map<number, string>();
    for (const item of rawData) {
      if (typeof item !== 'object' || item === null) {
        continue;
      }
      const record = item as Record<string, unknown>;
      const id =
        typeof record.id === 'number'
          ? record.id
          : Number(asString(record.id, '') || NaN);
      const name = asString(record.name, '');
      if (Number.isFinite(id) && name !== '') {
        cityNames.set(id, name);
      }
    }
    return cityNames;
  }

  static getFeaturedEvents(events: Event[]): Event[] {
    return events.filter((event) => event.featured === true);
  }
  
  static getFeaturedEvent(events: Event[]): Event | null {
    if (events.length === 0) return null;
    return events.find((event) => event.featured === true) ?? events[0];
  }

  // static getGridEvents(events: Event[]): Event[] {
  //   if (events.length <= 1) return events;
  //   return events.filter((event) => event.featured !== true);
  // }

  static getAvailableTickets(event: Event): number {
    return Math.max(0, event.capacity - event.ticketsSold);
  }

  static hasAvailability(event: Event): boolean {
    return this.getAvailableTickets(event) > 0;
  }

  static getCityOptions(events: Event[]): CityOption[] {
    const map = new Map<number, string>();
    for (const event of events) {
      if (!map.has(event.cityId)) {
        map.set(event.cityId, event.cityName);
      }
    }
    return Array.from(map, ([id, name]) => ({ id, name }));
  }

  static async createEvent(payload: CreateEventPayload): Promise<Event> {
    const response = await sendAdminRequest(APP_CONFIG.EVENTS_ENDPOINT, 'POST', payload);
    const rawData: unknown = await parseJsonResponse(
      response,
      'El servidor no respondió con un formato válido.',
    );
    return parseEvent(rawData);
  }

  static async updateEvent(id: number, payload: UpdateEventPayload): Promise<Event> {
    const response = await sendAdminRequest(`${APP_CONFIG.EVENTS_ENDPOINT}/${id}`, 'PUT', payload);
    const rawData: unknown = await parseJsonResponse(
      response,
      'El servidor no respondió con un formato válido.',
    );
    return parseEvent(rawData);
  }

  static async getAllCities(): Promise<City[]> {
    const response = await fetch(APP_CONFIG.CITIES_ENDPOINT);
    if (!response.ok) {
      throw new Error(
        `Error HTTP al obtener las ciudades: status ${response.status} (${response.statusText})`,
      );
    }
    const rawData: unknown = await parseJsonResponse(
      response,
      'El servidor no respondió con un formato válido.',
    );
    if (!Array.isArray(rawData)) {
      throw new Error('La respuesta de ciudades no tiene un formato válido (se esperaba un array).');
    }
    return rawData.map((item: unknown) => parseCity(item));
  }

  static async createCity(payload: CreateCityPayload): Promise<City> {
    const response = await sendAdminRequest(APP_CONFIG.CITIES_ENDPOINT, 'POST', payload);
    const rawData: unknown = await parseJsonResponse(
      response,
      'El servidor no respondió con un formato válido.',
    );
    return parseCity(rawData);
  }

  static async updateCity(id: number, payload: UpdateCityPayload): Promise<City> {
    const response = await sendAdminRequest(`${APP_CONFIG.CITIES_ENDPOINT}/${id}`, 'PUT', payload);
    const rawData: unknown = await parseJsonResponse(
      response,
      'El servidor no respondió con un formato válido.',
    );
    return parseCity(rawData);
  }

  static async deleteCity(id: number): Promise<void> {
    await sendAdminRequest(`${APP_CONFIG.CITIES_ENDPOINT}/${id}`, 'DELETE');
  }

  static async getMyTickets(): Promise<any[]> {
    const token = AuthService.getToken();
    if (!token) return [];

    try {
      const response = await fetch(
        `${APP_CONFIG.BOOKINGS_ENDPOINT.replace('/orders', '/users/me/tickets')}`,
        {
          method: 'GET',
          headers: {
            ...AuthService.getAuthHeaders(),
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) return [];

      const data = await response.json();
      return Array.isArray(data) ? data : [];
    } catch {
      return [];
    }
  }
}

export interface CityOption {
  id: number;
  name: string;
}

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

interface AdminFailureInfo {
  isJsonApi: boolean;
  serverMessage?: string;
}

async function readAdminFailure(response: Response): Promise<AdminFailureInfo> {
  let raw: string;
  try {
    raw = await response.text();
  } catch {
    return { isJsonApi: false };
  }
  let data: unknown;
  try {
    data = JSON.parse(raw) as unknown;
  } catch {
    return { isJsonApi: false };
  }
  if (!isEventRecord(data)) {
    return { isJsonApi: true };
  }
  const message = asString(data.message, '');
  return message !== ''
    ? { isJsonApi: true, serverMessage: message }
    : { isJsonApi: true };
}

function buildAdminErrorMessage(
  status: number,
  serverMessage: string | undefined,
): string {
  if (status === 400) {
    return 'Los datos del evento no son válidos. Revisa los campos e inténtalo de nuevo.';
  }
  if (status === 401) {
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

async function sendAdminRequest(
  url: string,
  method: 'POST' | 'PUT' | 'DELETE',
  payload?: unknown,
): Promise<Response> {
  const response = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...AdminAuthService.getAuthHeaders(),
    },
    // c8 ignore next -- las operaciones públicas siempre envían payload
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
  if (!response.ok) {
    const { isJsonApi, serverMessage } = await readAdminFailure(response);
    if (!isJsonApi) {
      throw new AdminRequestError(
        response.status,
        'El servidor no respondió con un formato válido.',
      );
    }
    throw new AdminRequestError(
      response.status,
      buildAdminErrorMessage(response.status, serverMessage),
    );
  }
return response;
}