import { describe, expect, it } from 'vitest';
import { EventStatus, type Event } from '../../core/models';
import {
  applyEventFilter,
  EMPTY_EVENT_FILTER,
  filterEvents,
  getAvailableCities,
  getAvailableStatuses,
  sortEvents,
} from './event-filter.utils';

const sampleEvents: Event[] = [
  {
    id: 1,
    code: 'EVT-1',
    cityId: 1,
    cityName: 'Santiago',
    name: 'Noche de Jazz',
    venue: 'Club Jazz',
    capacity: 100,
    ticketsSold: 20,
    artist: 'Trío Sur',
    eventDate: new Date(2026, 6, 10),
    eventTime: '20:00',
    price: 15000,
    featured: true,
    status: EventStatus.ON_SALE,
  },
  {
    id: 2,
    code: 'EVT-2',
    cityId: 2,
    cityName: 'Valparaíso',
    name: 'Funk Session',
    venue: 'Teatro Puerto',
    capacity: 200,
    ticketsSold: 190,
    artist: 'Groove Band',
    eventDate: new Date(2026, 5, 5),
    eventTime: '21:00',
    price: 10000,
    featured: false,
    status: EventStatus.SOLD_OUT,
  },
  {
    id: 3,
    code: 'EVT-3',
    cityId: 1,
    cityName: '  ',
    name: 'Alma Neo-Soul',
    venue: 'Sala 1',
    capacity: 150,
    ticketsSold: 0,
    artist: 'Luna',
    eventDate: new Date(2026, 7, 1),
    eventTime: '19:30',
    price: 25000,
    featured: false,
    status: EventStatus.SCHEDULED,
  },
];

describe('event-filter.utils', () => {
  it('returns sorted unique non-empty cities', () => {
    expect(getAvailableCities(sampleEvents)).toEqual(['Santiago', 'Valparaíso']);
  });

  it('returns unique statuses', () => {
    expect(getAvailableStatuses(sampleEvents)).toEqual([
      EventStatus.ON_SALE,
      EventStatus.SOLD_OUT,
      EventStatus.SCHEDULED,
    ]);
  });

  it('filters by city, status, and search query', () => {
    expect(
      filterEvents(sampleEvents, { ...EMPTY_EVENT_FILTER, city: 'Santiago' }).map((e) => e.id),
    ).toEqual([1]);

    expect(
      filterEvents(sampleEvents, { ...EMPTY_EVENT_FILTER, status: EventStatus.SOLD_OUT }).map(
        (e) => e.id,
      ),
    ).toEqual([2]);

    expect(
      filterEvents(sampleEvents, { ...EMPTY_EVENT_FILTER, query: 'groove' }).map((e) => e.id),
    ).toEqual([2]);
  });

  it('sorts by date, price-asc, price-desc, name, and availability', () => {
    expect(sortEvents(sampleEvents, 'date').map((e) => e.id)).toEqual([2, 1, 3]);
    expect(sortEvents(sampleEvents, 'price-asc').map((e) => e.id)).toEqual([2, 1, 3]);
    expect(sortEvents(sampleEvents, 'price-desc').map((e) => e.id)).toEqual([3, 1, 2]);
    expect(sortEvents(sampleEvents, 'name').map((e) => e.id)).toEqual([3, 2, 1]);
    expect(sortEvents(sampleEvents, 'availability').map((e) => e.id)).toEqual([3, 1, 2]);
  });

  it('applies filter and sort together', () => {
    const result = applyEventFilter(sampleEvents, {
      ...EMPTY_EVENT_FILTER,
      sort: 'price-desc',
    });
    expect(result.map((e) => e.id)).toEqual([3, 1, 2]);
  });
});
