import { describe, it, expect } from 'vitest';
import {
  EMPTY_EVENT_FILTER,
  applyEventFilter,
  filterEvents,
  getAvailableCities,
  getAvailableStatuses,
  sortEvents,
} from '../../src/utils/event.filter.utils';
import { EventStatus, type Event } from '../../src/models';

function buildEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: 1,
    code: 'evt-x',
    cityId: 1,
    cityName: 'Santiago',
    name: 'Noche Electrónica',
    artist: 'Los Sintetizadores',
    venue: 'La Media Torta',
    eventDate: new Date('2026-09-12T21:00:00'),
    eventTime: '21:00',
    price: 45000,
    capacity: 500,
    ticketsSold: 190,
    status: EventStatus.ON_SALE,
    featured: false,
    ...overrides,
  };
}

describe('event.filter.utils', () => {
  it('getAvailableCities devuelve ciudades únicas, recortadas y ordenadas', () => {
    const events = [
      buildEvent({ id: 1, cityName: 'Santiago' }),
      buildEvent({ id: 2, cityName: '  Santiago  ' }),
      buildEvent({ id: 3, cityName: 'Valparaíso' }),
      buildEvent({ id: 4, cityName: '' }),
    ];
    expect(getAvailableCities(events)).toEqual(['Santiago', 'Valparaíso']);
  });

  it('getAvailableStatuses devuelve estados únicos en orden de aparición', () => {
    const events = [
      buildEvent(),
      buildEvent({ status: EventStatus.SCHEDULED }),
      buildEvent(),
    ];
    expect(getAvailableStatuses(events)).toEqual([
      EventStatus.ON_SALE,
      EventStatus.SCHEDULED,
    ]);
  });

  it('filterEvents sin filtros devuelve todos los eventos', () => {
    const events = [buildEvent({ id: 1 }), buildEvent({ id: 2 })];
    expect(filterEvents(events, EMPTY_EVENT_FILTER)).toEqual(events);
  });

  it('filterEvents filtra por ciudad (incluyendo sin resultados)', () => {
    const events = [
      buildEvent({ id: 1, cityName: 'Santiago' }),
      buildEvent({ id: 2, cityName: 'Valparaíso' }),
    ];
    expect(filterEvents(events, { ...EMPTY_EVENT_FILTER, city: 'Santiago' }).map((e) => e.id)).toEqual([1]);
    expect(filterEvents(events, { ...EMPTY_EVENT_FILTER, city: 'Concepción' })).toEqual([]);
  });

  it('filterEvents filtra por estado (incluyendo sin resultados)', () => {
    const events = [
      buildEvent({ id: 1 }),
      buildEvent({ id: 2, status: EventStatus.SCHEDULED }),
    ];
    expect(filterEvents(events, { ...EMPTY_EVENT_FILTER, status: EventStatus.ON_SALE }).map((e) => e.id)).toEqual([1]);
    expect(filterEvents(events, { ...EMPTY_EVENT_FILTER, status: EventStatus.SOLD_OUT })).toEqual([]);
  });

  it('filterEvents busca por nombre o artista sin distinguir mayúsculas', () => {
    const events = [
      buildEvent({ id: 1, name: 'Noche Electrónica', artist: 'Los Sintetizadores' }),
      buildEvent({ id: 2, name: 'Jazz en la Catedral', artist: 'Trío Andino' }),
    ];
    expect(filterEvents(events, { ...EMPTY_EVENT_FILTER, query: 'NOCHE' }).map((e) => e.id)).toEqual([1]);
    expect(filterEvents(events, { ...EMPTY_EVENT_FILTER, query: 'trío' }).map((e) => e.id)).toEqual([2]);
    expect(filterEvents(events, { ...EMPTY_EVENT_FILTER, query: 'zzz' })).toEqual([]);
  });

  it('filterEvents ignora consultas de solo espacios', () => {
    const events = [buildEvent({ id: 1 })];
    expect(filterEvents(events, { ...EMPTY_EVENT_FILTER, query: '   ' })).toEqual(events);
  });

  it('filterEvents combina ciudad, estado y búsqueda', () => {
    const events = [
      buildEvent({ id: 1, name: 'Rock del Desierto', cityName: 'Santiago', status: EventStatus.SOLD_OUT }),
      buildEvent({ id: 2, name: 'Rock del Desierto', cityName: 'Valparaíso', status: EventStatus.SCHEDULED }),
      buildEvent({ id: 3, name: 'Jazz Suave', cityName: 'Santiago', status: EventStatus.ON_SALE }),
    ];
    const filter = { query: 'rock', city: 'Santiago', status: EventStatus.SOLD_OUT, sort: 'date' as const };
    expect(filterEvents(events, filter).map((e) => e.id)).toEqual([1]);
  });

  it('sortEvents por fecha ascendente (default)', () => {
    const a = buildEvent({ id: 1, eventDate: new Date('2026-09-12') });
    const b = buildEvent({ id: 2, eventDate: new Date('2026-08-01') });
    const c = buildEvent({ id: 3, eventDate: new Date('2026-10-20') });
    const list = [a, b, c];
    expect(sortEvents(list, 'date').map((e) => e.id)).toEqual([2, 1, 3]);
  });

  it('sortEvents por precio ascendente y descendente', () => {
    const a = buildEvent({ id: 1, price: 45000 });
    const b = buildEvent({ id: 2, price: 15000 });
    const c = buildEvent({ id: 3, price: 30000 });
    const list = [a, b, c];
    expect(sortEvents(list, 'price-asc').map((e) => e.id)).toEqual([2, 3, 1]);
    expect(sortEvents(list, 'price-desc').map((e) => e.id)).toEqual([1, 3, 2]);
  });

  it('sortEvents por nombre A–Z', () => {
    const a = buildEvent({ id: 1, name: 'Noche Electrónica' });
    const b = buildEvent({ id: 2, name: 'Jazz en la Catedral' });
    const c = buildEvent({ id: 3, name: 'Rock del Desierto' });
    const list = [a, b, c];
    expect(sortEvents(list, 'name').map((e) => e.id)).toEqual([2, 1, 3]);
  });

  it('sortEvents por disponibilidad descendente sin mutar el arreglo original', () => {
    const a = buildEvent({ id: 1, capacity: 500, ticketsSold: 190 });
    const b = buildEvent({ id: 2, capacity: 200, ticketsSold: 50 });
    const c = buildEvent({ id: 3, capacity: 300, ticketsSold: 0 });
    const list = [a, b, c];
    expect(sortEvents(list, 'availability').map((e) => e.id)).toEqual([1, 3, 2]);
    expect(list.map((e) => e.id)).toEqual([1, 2, 3]);
  });

  it('applyEventFilter combina filtrado y ordenamiento', () => {
    const events = [
      buildEvent({ id: 1, name: 'Rock del Desierto', cityName: 'Santiago', price: 45000 }),
      buildEvent({ id: 2, name: 'Rock del Desierto', cityName: 'Santiago', price: 30000 }),
      buildEvent({ id: 3, name: 'Rock del Desierto', cityName: 'Valparaíso', price: 10000 }),
    ];
    const result = applyEventFilter(events, { query: 'rock', city: 'Santiago', status: 'all', sort: 'price-asc' });
    expect(result.map((e) => e.id)).toEqual([2, 1]);
  });
});