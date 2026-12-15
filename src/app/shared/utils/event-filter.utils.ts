import { EventStatus, type Event } from '../../core/models';

export type SortCriterion =
  | 'date'
  | 'price-asc'
  | 'price-desc'
  | 'name'
  | 'availability';

export interface EventFilter {
  query: string;
  city: string;
  status: EventStatus | 'all';
  sort: SortCriterion;
}

export const EVENT_STATUS_LABELS: Record<EventStatus, string> = {
  [EventStatus.ON_SALE]: 'A la venta',
  [EventStatus.SCHEDULED]: 'Próximamente',
  [EventStatus.SOLD_OUT]: 'Agotado',
  [EventStatus.LIVE]: 'En vivo',
  [EventStatus.FINISHED]: 'Finalizado',
  [EventStatus.CANCELED]: 'Cancelado',
};

export const SORT_OPTIONS: ReadonlyArray<{ value: SortCriterion; label: string }> = [
  { value: 'date', label: 'Fecha' },
  { value: 'price-asc', label: 'Precio: menor a mayor' },
  { value: 'price-desc', label: 'Precio: mayor a menor' },
  { value: 'name', label: 'Nombre (A–Z)' },
  { value: 'availability', label: 'Más entradas disponibles' },
];

export const EMPTY_EVENT_FILTER: EventFilter = {
  query: '',
  city: 'all',
  status: 'all',
  sort: 'date',
};

export function getAvailableCities(events: Event[]): string[] {
  const cities = new Set<string>();
  events.forEach((event) => {
    const city = event.cityName.trim();
    if (city !== '') {
      cities.add(city);
    }
  });
  return [...cities].sort((a, b) => a.localeCompare(b, 'es'));
}

export function getAvailableStatuses(events: Event[]): EventStatus[] {
  return [...new Set(events.map((event) => event.status))];
}

export function filterEvents(events: Event[], filter: EventFilter): Event[] {
  const query = filter.query.trim().toLowerCase();
  return events.filter((event) => {
    if (filter.city !== 'all' && event.cityName.trim() !== filter.city) {
      return false;
    }
    if (filter.status !== 'all' && event.status !== filter.status) {
      return false;
    }
    if (
      query !== '' &&
      !`${event.name} ${event.artist}`.toLowerCase().includes(query)
    ) {
      return false;
    }
    return true;
  });
}

export function sortEvents(events: Event[], sort: SortCriterion): Event[] {
  const sorted = [...events];
  switch (sort) {
    case 'price-asc':
      sorted.sort((a, b) => a.price - b.price);
      break;
    case 'price-desc':
      sorted.sort((a, b) => b.price - a.price);
      break;
    case 'name':
      sorted.sort((a, b) => a.name.localeCompare(b.name, 'es'));
      break;
    case 'availability':
      sorted.sort(
        (a, b) =>
          b.capacity - b.ticketsSold - (a.capacity - a.ticketsSold),
      );
      break;
    default:
      sorted.sort((a, b) => a.eventDate.getTime() - b.eventDate.getTime());
      break;
  }
  return sorted;
}

export function applyEventFilter(events: Event[], filter: EventFilter): Event[] {
  return sortEvents(filterEvents(events, filter), filter.sort);
}

export function buildEventSlug(event: Pick<Event, 'id' | 'name'>): string {
  const base = event.name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base ? `${base}-${event.id}` : String(event.id);
}

export function extractEventIdFromSlug(slug: string | null): number {
  if (!slug) return Number.NaN;
  const match = slug.trim().match(/(\d+)$/);
  return match ? Number(match[1]) : Number.NaN;
}
