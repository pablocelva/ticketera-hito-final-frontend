import { describe, it, expect, vi, afterEach } from 'vitest';
import { EventService, parseEvent } from '../../src/services/event.service';
import { EventStatus, type Event } from '../../src/models';

const cityNames = new Map<number, string>([
  [1, 'Bogotá'],
  [2, 'Lima'],
]);

const rawEvents = [
  { id: 1, code: 'evt-1', name: 'Noche Electrónica', artist: 'Los Sintetizadores',
    venue: 'La Media Torta', cityId: 1, eventDate: '2026-09-12T21:00:00',
    eventTime: '21:00', price: 45000, capacity: 500, ticketsSold: 190,
    status: 'ON_SALE', featured: true },
  { id: 2, code: 'evt-2', name: 'Jazz Fusión', artist: 'Trío Horizontes',
    status: 'DESCONOCIDO' },
];
const rawCities = [
  { id: 1, code: 'BOG', name: 'Bogotá' },
  { id: 2, code: 'LIM', name: 'Lima' },
];

function buildEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 1, code: 'evt-1', cityId: 1, cityName: 'Bogotá',
    name: 'Noche Electrónica', venue: 'La Media Torta',
    capacity: 500, ticketsSold: 190, artist: 'Los Sintetizadores',
    eventDate: new Date('2026-09-12T21:00:00'), eventTime: '21:00',
    price: 45000, status: EventStatus.ON_SALE, featured: false,
    ...overrides,
  };
}

function stubApiOk() {
  vi.stubGlobal('fetch', vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => rawEvents })
    .mockResolvedValueOnce({ ok: true, json: async () => rawCities }));
}

describe('EventService', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('mapea eventos del backend: name, cityId→cityName, eventDate, eventTime, featured', async () => {
    stubApiOk();
    const events = await EventService.getAllEvents();
    expect(events).toHaveLength(2);
    expect(events[0].name).toBe('Noche Electrónica');
    expect(events[0].cityName).toBe('Bogotá');
    expect(events[0].cityId).toBe(1);
    expect(events[0].featured).toBe(true);
    expect(events[0].eventDate).toBeInstanceOf(Date);
    expect(events[0].eventTime).toBe('21:00');
    expect(events[1].cityName).toBe('Ciudad por confirmar');
    expect(events[1].status).toBe(EventStatus.SCHEDULED);
  });

  it('lanza error si la API de eventos falla', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: false, status: 500, statusText: 'Server Error' })
      .mockResolvedValueOnce({ ok: true, json: async () => rawCities }));
    await expect(EventService.getAllEvents()).rejects.toThrow('Error HTTP');
  });

  it('parseEvent rechaza entradas que no sean objetos', () => {
    expect(() => parseEvent(null)).toThrow('se esperaba un objeto');
  });

  it('parseEvent resuelve cityId→cityName con el map', () => {
    const e = parseEvent({ id: 5, name: 'Jazz', cityId: 2 }, cityNames);
    expect(e.cityName).toBe('Lima');
    expect(e.cityId).toBe(2);
  });

  it('parseEvent usa el cityId como fallback si no está en el map', () => {
    const e = parseEvent({ id: 6, name: 'Jazz', cityId: 99 }, cityNames);
    expect(e.cityName).toBe('99');
  });

  it('getFeaturedEvent / getFeaturedEvents / disponibilidad', () => {
    const featured1 = buildEvent({ id: 1, featured: true });
    const featured2 = buildEvent({ id: 3, featured: true });
    const normal = buildEvent({ id: 2, featured: false });
    expect(EventService.getFeaturedEvent([normal, featured1])?.id).toBe(1);
    expect(EventService.getFeaturedEvent([])).toBeNull();
    expect(EventService.getFeaturedEvents([normal, featured1, featured2])).toEqual([featured1, featured2]);
    expect(EventService.getFeaturedEvents([normal])).toEqual([]);
    expect(EventService.getAvailableTickets(buildEvent())).toBe(310);
    expect(EventService.hasAvailability(buildEvent())).toBe(true);
  });

  it('getAllEvents tolera una falla de la API de ciudades', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => rawEvents })
      .mockResolvedValueOnce({ ok: false, status: 500 }));
    const events = await EventService.getAllEvents();
    expect(events[0].cityName).toBe('1');
  });

  it('getAllEvents rechaza respuestas de eventos que no sean un array', async () => {
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ no: 1 }) })
      .mockResolvedValueOnce({ ok: true, json: async () => rawCities }));
    await expect(EventService.getAllEvents()).rejects.toThrow('formato válido');
  });

  it('parseCityNames ignora respuestas inválidas', async () => {
    const r1 = await EventService.parseCityNames({
      ok: true,
      json: async () => {
        throw new Error('boom');
      },
    } as unknown as Response);
    expect(r1.size).toBe(0);
    const r2 = await EventService.parseCityNames({
      ok: true,
      json: async () => ({ no: 1 }),
    } as unknown as Response);
    expect(r2.size).toBe(0);
  });

  it('parseCityNames descarta entradas inválidas y acepta ids en string', async () => {
    const result = await EventService.parseCityNames({
      ok: true,
      json: async () => [
        42,
        { id: '3', name: 'Valparaíso' },
        { id: '', name: 'Rara' },
        { id: 7, name: '' },
      ],
    } as unknown as Response);
    expect(result.get(3)).toBe('Valparaíso');
    expect(result.size).toBe(1);
  });

  it('parseEvent conserva imageUrl cuando viene', () => {
    const e = parseEvent({ id: 9, name: 'X', cityId: 1, imageUrl: '/x.webp' }, cityNames);
    expect(e.imageUrl).toBe('/x.webp');
  });
});