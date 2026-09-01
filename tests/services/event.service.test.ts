import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  AdminRequestError,
  EventService,
  parseCity,
  parseEvent,
  type CreateEventPayload,
  type UpdateEventPayload,
} from '../../src/services/event.service';
import { APP_CONFIG } from '../../src/config/app.config';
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
  afterEach(() => {
    vi.unstubAllGlobals();
    sessionStorage.clear();
  });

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
    expect(() => parseEvent([] as unknown)).toThrow('se esperaba un objeto');
  });

  describe('parseCity', () => {
    it('rechaza entradas que no sean objetos', () => {
      expect(() => parseCity(null)).toThrow('se esperaba un objeto');
      expect(() => parseCity('x' as unknown)).toThrow('se esperaba un objeto');
    });

    it('mapea id numérico y campos de texto', () => {
      expect(parseCity({ id: 1, code: 'BOG', name: 'Bogotá' })).toEqual({
        id: 1,
        code: 'BOG',
        name: 'Bogotá',
      });
    });

    it('convierte id en string y aplica fallbacks', () => {
      expect(parseCity({ id: '3', code: '', name: 42 })).toEqual({
        id: 3,
        code: '',
        name: '',
      });
    });

    it('usa 0 como id si no se puede convertir', () => {
      expect(parseCity({ id: undefined, code: 'X', name: 'Ciudad' })).toEqual({
        id: 0,
        code: 'X',
        name: 'Ciudad',
      });
    });

    it('aplica fallback a code cuando no es un string', () => {
      expect(parseCity({ id: 1, code: 123, name: 'Bogotá' })).toEqual({
        id: 1,
        code: '',
        name: 'Bogotá',
      });
    });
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

  it('parseCityNames salta items null y acepta ids numéricos', async () => {
    const result = await EventService.parseCityNames({
      ok: true,
      json: async () => [null, { id: 5, name: 'Quito' }],
    } as unknown as Response);
    expect(result.get(5)).toBe('Quito');
    expect(result.size).toBe(1);
  });

  it('parseEvent conserva imageUrl cuando viene', () => {
    const e = parseEvent({ id: 9, name: 'X', cityId: 1, imageUrl: '/x.webp' }, cityNames);
    expect(e.imageUrl).toBe('/x.webp');
  });

  describe('operaciones de administración', () => {
    const createPayload = (): CreateEventPayload => ({
      cityId: 1,
      name: 'Noche Electrónica',
      venue: 'La Media Torta',
      capacity: 500,
      artist: 'Los Sintetizadores',
      eventDate: '2026-09-12T21:00',
      eventTime: '21:00',
      price: 45000,
      imageUrl: '/images/electronica.webp',
      featured: true,
      status: EventStatus.ON_SALE,
    });

    const updatePayload = (): UpdateEventPayload => ({
      name: 'Noche Electrónica',
      venue: 'La Media Torta',
      capacity: 500,
      artist: 'Los Sintetizadores',
      eventDate: '2026-09-12T21:00',
      eventTime: '21:00',
      price: 45000,
      imageUrl: '/images/electronica.webp',
      featured: true,
      status: EventStatus.ON_SALE,
    });

    const stubAdminFailure = (status: number, text: () => Promise<string>): void => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status, text }));
    };

    it('getCityOptions genera opciones únicas por ciudad', () => {
      const events = [
        buildEvent({ id: 1, cityId: 2, cityName: 'Lima' }),
        buildEvent({ id: 2, cityId: 2, cityName: 'Lima' }),
        buildEvent({ id: 3, cityId: 1, cityName: 'Bogotá' }),
      ];
      expect(EventService.getCityOptions(events)).toEqual([
        { id: 2, name: 'Lima' },
        { id: 1, name: 'Bogotá' },
      ]);
    });

    it('createEvent hace POST con Bearer Auth y el payload', async () => {
      sessionStorage.clear();
      sessionStorage.setItem('ticketera.admin.token', 'jwt-token');
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 10, name: 'Noche Electrónica', venue: 'La Media Torta', capacity: 500,
          cityId: 1, eventDate: '2026-09-12T21:00:00', eventTime: '21:00',
          price: 45000, ticketsSold: 0, status: 'ON_SALE', featured: true,
        }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const created = await EventService.createEvent(createPayload());

      expect(fetchMock).toHaveBeenCalledWith(
        APP_CONFIG.EVENTS_ENDPOINT,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer jwt-token',
          },
          body: JSON.stringify(createPayload()),
        },
      );
      expect(created.id).toBe(10);
      expect(created.name).toBe('Noche Electrónica');
    });

    it('updateEvent hace PUT sin Authorization si no hay sesión', async () => {
      sessionStorage.clear();
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          id: 7, name: 'Jazz Fusión', venue: 'Club', capacity: 200,
          cityId: 2, eventDate: '2026-10-01T20:00:00', eventTime: '20:00',
          price: 100, ticketsSold: 0, status: 'SCHEDULED', featured: false,
        }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const updated = await EventService.updateEvent(7, updatePayload());

      expect(fetchMock).toHaveBeenCalledWith(
        `${APP_CONFIG.EVENTS_ENDPOINT}/7`,
        expect.objectContaining({ method: 'PUT' }),
      );
      expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
        headers: { 'Content-Type': 'application/json' },
      });
      expect(updated.id).toBe(7);
    });

    const errorCases: Array<[number, string]> = [
      [400, 'Los datos del evento no son válidos.'],
      [401, 'Las credenciales de administrador no son válidas.'],
      [404, 'El evento solicitado no existe.'],
      [409, 'el evento tiene entradas vendidas'],
      [422, 'regla de negocio'],
      [500, 'Ocurrió un error en el servidor'],
    ];

    it.each(errorCases)(
      'mapea el error HTTP %i a un mensaje claro',
      async (status, expected) => {
        stubAdminFailure(status, async () => JSON.stringify({ message: '' }));
        const promise = EventService.createEvent(createPayload());
        await expect(promise).rejects.toBeInstanceOf(AdminRequestError);
        await expect(promise).rejects.toThrow(expected);
      },
    );

    it('usa el mensaje del servidor para estados no estándar', async () => {
      stubAdminFailure(418, async () => JSON.stringify({ message: 'Soy una tetera' }));
      await expect(EventService.createEvent(createPayload())).rejects.toThrow('Soy una tetera');
    });

    it('usa el mensaje por defecto si la respuesta JSON no trae message', async () => {
      stubAdminFailure(429, async () => JSON.stringify([1, 2]));
      await expect(EventService.createEvent(createPayload())).rejects.toThrow(
        'No fue posible completar la operación',
      );
    });

    it('falla con mensaje de formato si el body no es JSON', async () => {
      stubAdminFailure(422, async () => 'no-json');
      await expect(EventService.createEvent(createPayload())).rejects.toThrow(
        'no respondió con un formato válido',
      );
    });

    it('falla con mensaje de formato si no se puede leer el body', async () => {
      stubAdminFailure(500, async () => {
        throw new Error('net');
      });
      await expect(EventService.createEvent(createPayload())).rejects.toThrow(
        'no respondió con un formato válido',
      );
    });

    it('expone el status HTTP en AdminRequestError', async () => {
      stubAdminFailure(409, async () => JSON.stringify({ message: '' }));
      const error: unknown = await EventService.createEvent(createPayload()).catch(
        (e: unknown) => e,
      );
      expect(error).toBeInstanceOf(AdminRequestError);
      expect((error as AdminRequestError).status).toBe(409);
    });

    it('getAllCities mapea las ciudades', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        json: async () => rawCities,
      }));
      const cities = await EventService.getAllCities();
      expect(cities).toEqual([
        { id: 1, code: 'BOG', name: 'Bogotá' },
        { id: 2, code: 'LIM', name: 'Lima' },
      ]);
    });

    it('getAllCities lanza error si la API falla', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Server Error',
      }));
      await expect(EventService.getAllCities()).rejects.toThrow('Error HTTP');
    });

    it('getAllCities rechaza respuestas que no sean un array', async () => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ no: 1 }),
      }));
      await expect(EventService.getAllCities()).rejects.toThrow('formato válido');
    });

    it('createCity hace POST con Bearer y mapea la ciudad', async () => {
      sessionStorage.clear();
      sessionStorage.setItem('ticketera.admin.token', 'jwt-token');
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ id: 4, code: 'MAD', name: 'Madrid' }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const city = await EventService.createCity({ code: 'mad', name: 'Madrid' });

      expect(fetchMock).toHaveBeenCalledWith(
        APP_CONFIG.CITIES_ENDPOINT,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer jwt-token',
          },
          body: JSON.stringify({ code: 'mad', name: 'Madrid' }),
        },
      );
      expect(city).toEqual({ id: 4, code: 'MAD', name: 'Madrid' });
    });

    it('updateCity hace PUT y mapea la ciudad', async () => {
      sessionStorage.clear();
      sessionStorage.setItem('ticketera.admin.token', 'jwt-token');
      const fetchMock = vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ id: 2, code: 'LIM', name: 'Lima Metropolitana' }),
      });
      vi.stubGlobal('fetch', fetchMock);

      const city = await EventService.updateCity(2, { name: 'Lima Metropolitana' });

      expect(fetchMock).toHaveBeenCalledWith(
        `${APP_CONFIG.CITIES_ENDPOINT}/2`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer jwt-token',
          },
          body: JSON.stringify({ name: 'Lima Metropolitana' }),
        },
      );
      expect(city.name).toBe('Lima Metropolitana');
    });

    it('deleteCity hace DELETE con Bearer y no devuelve nada', async () => {
      sessionStorage.clear();
      sessionStorage.setItem('ticketera.admin.token', 'jwt-token');
      const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 204 });
      vi.stubGlobal('fetch', fetchMock);

      await EventService.deleteCity(3);

      expect(fetchMock).toHaveBeenCalledWith(
        `${APP_CONFIG.CITIES_ENDPOINT}/3`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer jwt-token',
          },
        },
      );
    });

    it('deleteCity falla con mensaje de formato si el body no es JSON', async () => {
      sessionStorage.clear();
      sessionStorage.setItem('ticketera.admin.token', 'jwt-token');
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'boom',
      }));
      await expect(EventService.deleteCity(3)).rejects.toThrow('formato válido');
    });

    it('deleteCity lanza AdminRequestError con el status y mensaje del servidor', async () => {
      sessionStorage.clear();
      sessionStorage.setItem('ticketera.admin.token', 'jwt-token');
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        text: async () => JSON.stringify({ message: 'tiene entradas' }),
      }));
      const error: unknown = await EventService.deleteCity(3).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(AdminRequestError);
      expect((error as AdminRequestError).status).toBe(422);
      expect((error as AdminRequestError).message).toContain('regla de negocio');
    });
  });
});