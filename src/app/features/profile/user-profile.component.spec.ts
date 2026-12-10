import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { UserProfileComponent } from './user-profile.component';
import { APP_CONFIG } from '../../core/config/app.config';

describe('UserProfileComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [UserProfileComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('renders enriched tickets with event name and venue', () => {
    const fixture = TestBed.createComponent(UserProfileComponent);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/users/me/tickets').flush([
      {
        id: 'tkt-1',
        code: 'TKT-ABC',
        eventId: 10,
        customerName: 'Pablo',
        unitPrice: 15000,
        purchaseDate: '2026-06-01T18:30:00',
      },
    ]);
    httpMock.expectOne(APP_CONFIG.CITIES_ENDPOINT).flush([{ id: 1, code: 'SCL', name: 'Santiago' }]);
    httpMock.expectOne(APP_CONFIG.EVENTS_ENDPOINT).flush([
      {
        id: 10,
        code: 'EVT-10',
        cityId: 1,
        name: 'Noche Funk',
        venue: 'Club Chocolate',
        capacity: 100,
        ticketsSold: 20,
        artist: 'Los Funk',
        eventDate: '2026-06-20T21:00:00Z',
        eventTime: '21:00',
        price: 15000,
        featured: false,
        status: 'ON_SALE',
      },
    ]);

    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Noche Funk');
    expect(text).toContain('Club Chocolate');
    expect(text).toContain('TKT-ABC');
  });

  it('renders empty state when user has no tickets', () => {
    const fixture = TestBed.createComponent(UserProfileComponent);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/users/me/tickets').flush([]);
    httpMock.expectOne(APP_CONFIG.CITIES_ENDPOINT).flush([]);
    httpMock.expectOne(APP_CONFIG.EVENTS_ENDPOINT).flush([]);

    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Aún no tienes entradas reservadas',
    );
  });
});
