import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdminBoardComponent } from './admin-board.component';
import { APP_CONFIG } from '../../core/config/app.config';

describe('AdminBoardComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminBoardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads events and cities and displays them', () => {
    const fixture = TestBed.createComponent(AdminBoardComponent);
    fixture.detectChanges();

    const citiesReqs = httpMock.match(APP_CONFIG.CITIES_ENDPOINT);
    expect(citiesReqs.length).toBe(2);
    citiesReqs.forEach((req) => req.flush([{ id: 1, code: 'SCL', name: 'Santiago' }]));

    httpMock.expectOne(APP_CONFIG.EVENTS_ENDPOINT).flush([
      {
        id: 1,
        code: 'EVT-1',
        cityId: 1,
        name: 'Festival Indie',
        venue: 'Parque',
        capacity: 500,
        ticketsSold: 50,
        artist: 'Banda X',
        eventDate: '2026-08-01T20:00:00Z',
        eventTime: '20:00',
        price: 20000,
        featured: true,
        status: 'ON_SALE',
      },
    ]);

    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Festival Indie');
    expect(text).toContain('Santiago');
  });
});
