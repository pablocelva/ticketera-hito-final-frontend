import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { BookingService, parseBooking } from './booking.service';
import { APP_CONFIG } from '../config/app.config';
import { BookingStatus } from '../models';

describe('BookingService', () => {
  let service: BookingService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BookingService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('creates a booking and parses response', async () => {
    const promise = firstValueFrom(
      service.createBooking({
        eventId: 1,
        customerName: 'Ana',
        customerEmail: 'ana@test.com',
        quantity: 2,
        unitPrice: 10000,
      }),
    );

    const req = httpMock.expectOne(APP_CONFIG.BOOKINGS_ENDPOINT);
    expect(req.request.method).toBe('POST');
    req.flush({
      id: 'ord-1',
      eventId: '1',
      customerName: 'Ana',
      customerEmail: 'ana@test.com',
      ticketsPurchased: 2,
      unitPrice: 10000,
      totalPrice: 20000,
      status: 'CONFIRMED',
      createdAt: '2026-06-01T12:00:00Z',
    });

    const booking = await promise;
    expect(booking.id).toBe('ord-1');
    expect(booking.quantity).toBe(2);
    expect(booking.status).toBe(BookingStatus.CONFIRMED);
  });

  it('maps 409 conflict to friendly stock error message', async () => {
    const promise = firstValueFrom(
      service.createBooking({
        eventId: 1,
        customerName: 'Ana',
        customerEmail: 'ana@test.com',
        quantity: 50,
        unitPrice: 10000,
      }),
    );

    httpMock
      .expectOne(APP_CONFIG.BOOKINGS_ENDPOINT)
      .flush({ error: 'Not enough tickets' }, { status: 409, statusText: 'Conflict' });

    await expect(promise).rejects.toThrow(
      'No hay entradas suficientes para el evento seleccionado.',
    );
  });

  it('throws on invalid parseBooking input', () => {
    expect(() => parseBooking('invalid')).toThrow();
  });
});
