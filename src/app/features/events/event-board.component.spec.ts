import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { EventBoardComponent } from './event-board.component';
import { APP_CONFIG } from '../../core/config/app.config';

describe('EventBoardComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EventBoardComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads, renders, filters, and resets events from the API', () => {
    const fixture = TestBed.createComponent(EventBoardComponent);
    fixture.detectChanges();

    httpMock.expectOne(APP_CONFIG.CITIES_ENDPOINT).flush([{ id: 1, code: 'SCL', name: 'Santiago' }]);
    httpMock.expectOne(APP_CONFIG.EVENTS_ENDPOINT).flush([
      {
        id: 1,
        code: 'EVT-1',
        cityId: 1,
        name: 'Noche de Jazz',
        venue: 'Club Jazz',
        capacity: 100,
        ticketsSold: 10,
        artist: 'Trío Sur',
        eventDate: '2026-06-15T20:00:00Z',
        eventTime: '20:00',
        price: 15000,
        featured: true,
        status: 'ON_SALE',
      },
    ]);

    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Noche de Jazz');
    expect(el.textContent).toContain('1 Evento en cartelera');

    // Filter with non-matching query -> empty state
    const search = el.querySelector<HTMLInputElement>('#filter-query')!;
    search.value = 'inexistente';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(el.textContent).toContain('Sin resultados');

    // Reset filters
    el.querySelector<HTMLButtonElement>('[aria-label="Limpiar filtros"]')!.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Noche de Jazz');
  });

  it('shows error state when events request fails', () => {
    const fixture = TestBed.createComponent(EventBoardComponent);
    fixture.detectChanges();

    httpMock.expectOne(APP_CONFIG.CITIES_ENDPOINT).flush([]);
    httpMock
      .expectOne(APP_CONFIG.EVENTS_ENDPOINT)
      .flush('error', { status: 500, statusText: 'Server Error' });

    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('No pudimos cargar los eventos');
  });
});
