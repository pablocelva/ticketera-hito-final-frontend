
export enum EventStatus {
  SCHEDULED = 'SCHEDULED',
  ON_SALE = 'ON_SALE',
  SOLD_OUT = 'SOLD_OUT',
  LIVE = 'LIVE',
  FINISHED = 'FINISHED',
  CANCELED = 'CANCELED',
}

export interface Event {
  id: number;
  code: string;
  cityId: number;
  cityName: string;      // presentación: nombre de ciudad resuelto por el servicio
  name: string;
  venue: string;
  capacity: number;
  ticketsSold: number;
  artist: string;
  eventDate: Date;
  eventTime: string;
  price: number;
  imageUrl?: string;
  featured: boolean;
status: EventStatus;
}