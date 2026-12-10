import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BookingFormComponent } from './booking-form.component';
import { EventStatus, type Event } from '../../../core/models';
import { APP_CONFIG } from '../../../core/config/app.config';

const mockEvent: Event = {
  id: 1,
  code: 'EVT-1',
  cityId: 1,
  cityName: 'Santiago',
  name: 'Funk Night',
  venue: 'Teatro',
  capacity: 50,
  ticketsSold: 5,
  artist: 'Groove',
  eventDate: new Date(2026, 5, 10),
  eventTime: '21:00',
  price: 12000,
  featured: false,
  status: EventStatus.ON_SALE,
};

describe('BookingFormComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [BookingFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('submits a valid booking and displays confirmation', () => {
    const fixture = TestBed.createComponent(BookingFormComponent);
    fixture.componentRef.setInput('event', mockEvent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const nameInput = el.querySelector<HTMLInputElement>('#booking-name')!;
    const emailInput = el.querySelector<HTMLInputElement>('#booking-email')!;
    nameInput.value = 'Ana Pérez';
    nameInput.dispatchEvent(new Event('input'));
    emailInput.value = 'ana@test.com';
    emailInput.dispatchEvent(new Event('input'));

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));

    const req = httpMock.expectOne(APP_CONFIG.BOOKINGS_ENDPOINT);
    expect(req.request.method).toBe('POST');
    req.flush({
      id: 'ORD-99',
      eventId: '1',
      customerName: 'Ana Pérez',
      customerEmail: 'ana@test.com',
      ticketsPurchased: 1,
      unitPrice: 12000,
      totalPrice: 12000,
      status: 'CONFIRMED',
    });

    fixture.detectChanges();
    expect(el.textContent).toContain('¡Reserva confirmada!');
    expect(el.textContent).toContain('ORD-99');
  });
});
