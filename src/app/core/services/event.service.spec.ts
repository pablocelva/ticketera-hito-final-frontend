import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { AdminRequestError, EventService, parseCity, parseEvent } from './event.service';
import { APP_CONFIG } from '../config/app.config';
import { EventStatus } from '../models';

describe('EventService', () => {
  let service: EventService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(EventService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads events and resolves city names from /cities', async () => {
    const promise = firstValueFrom(service.getAllEvents());
    const eventsReq = httpMock.expectOne(APP_CONFIG.EVENTS_ENDPOINT);
    const citiesReq = httpMock.expectOne(APP_CONFIG.CITIES_ENDPOINT);

    citiesReq.flush([{ id: 1, code: 'SCL', name: 'Santiago' }]);
    eventsReq.flush([
      {
        id: 10,
        code: 'EVT-10',
        cityId: 1,
        name: 'Jazz Night',
        venue: 'Club',
        capacity: 100,
        ticketsSold: 10,
        artist: 'Trio',
        eventDate: '2026-06-01T20:00:00Z',
        eventTime: '20:00',
        price: 15000,
        featured: true,
        status: 'ON_SALE',
      },
    ]);

    const events = await promise;
    expect(events).toHaveLength(1);
    expect(events[0].cityName).toBe('Santiago');
    expect(events[0].status).toBe(EventStatus.ON_SALE);
    expect(service.getFeaturedEvent(events)?.id).toBe(10);
    expect(service.getFeaturedEvent([])).toBeNull();
  });

  it('maps admin HTTP errors (400, 401, 404, 409, 422, 500) to AdminRequestError', async () => {
    for (const status of [400, 401, 404, 409, 422, 500]) {
      const promise = firstValueFrom(service.deleteEvent(10));
      httpMock
        .expectOne(`${APP_CONFIG.EVENTS_ENDPOINT}/10`)
        .flush({ message: 'Err' }, { status, statusText: 'Err' });
      await expect(promise).rejects.toThrow(AdminRequestError);
    }
  });

  it('supports city CRUD and returns empty array on getMyTickets error', async () => {
    const citiesPromise = firstValueFrom(service.getAllCities());
    httpMock.expectOne(APP_CONFIG.CITIES_ENDPOINT).flush([{ id: 1, code: 'SCL', name: 'Santiago' }]);
    expect(await citiesPromise).toEqual([{ id: 1, code: 'SCL', name: 'Santiago' }]);

    const createP = firstValueFrom(service.createCity({ code: 'VAL', name: 'Valpo' }));
    httpMock.expectOne(APP_CONFIG.CITIES_ENDPOINT).flush({ id: 2, code: 'VAL', name: 'Valpo' });
    expect((await createP).code).toBe('VAL');

    const updateP = firstValueFrom(service.updateCity(2, { name: 'Valparaíso' }));
    httpMock
      .expectOne(`${APP_CONFIG.CITIES_ENDPOINT}/2`)
      .flush({ id: 2, code: 'VAL', name: 'Valparaíso' });
    expect((await updateP).name).toBe('Valparaíso');

    const delP = firstValueFrom(service.deleteCity(2));
    httpMock.expectOne(`${APP_CONFIG.CITIES_ENDPOINT}/2`).flush(null);
    await delP;

    const ticketsPromise = firstValueFrom(service.getMyTickets());
    httpMock
      .expectOne('/api/v1/users/me/tickets')
      .flush('error', { status: 401, statusText: 'Unauthorized' });
    expect(await ticketsPromise).toEqual([]);
  });

  it('throws on invalid parseEvent / parseCity input', () => {
    expect(() => parseEvent(null)).toThrow();
    expect(() => parseCity(null)).toThrow();
  });
});
