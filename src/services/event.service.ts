import { type Event, EventStatus } from '../models';
import { APP_CONFIG } from '../config/app.config';
import { parseJsonResponse } from '../utils/http.utils';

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
}