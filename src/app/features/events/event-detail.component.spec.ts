import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { EventDetailComponent } from './event-detail.component';
import { CartService } from '../../core/services/cart.service';
import { APP_CONFIG } from '../../core/config/app.config';

describe('EventDetailComponent', () => {
  let httpMock: HttpTestingController;

  function setup(id: string) {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [EventDetailComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id }) } },
        },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    return TestBed.createComponent(EventDetailComponent);
  }

  afterEach(() => {
    httpMock?.verify();
    sessionStorage.clear();
  });

  it('loads event details and adds to cart', () => {
    const fixture = setup('5');
    fixture.detectChanges();

    httpMock.expectOne(APP_CONFIG.CITIES_ENDPOINT).flush([{ id: 1, code: 'SCL', name: 'Santiago' }]);
    httpMock.expectOne(`${APP_CONFIG.EVENTS_ENDPOINT}/5`).flush({
      id: 5,
      code: 'EVT-5',
      cityId: 1,
      name: 'Neo-Soul Live',
      venue: 'Teatro Nescafé',
      capacity: 300,
      ticketsSold: 50,
      artist: 'Braxton',
      eventDate: '2026-12-20T20:00:00Z',
      eventTime: '20:00',
      price: 25000,
      featured: true,
      status: 'ON_SALE',
    });

    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Neo-Soul Live');
    expect(el.textContent).toContain('Teatro Nescafé');

    el.querySelector<HTMLButtonElement>('button')!.click();
    expect(TestBed.inject(CartService).totalItems()).toBe(1);
  });

  it('shows error state for invalid id param', () => {
    const fixture = setup('abc');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Evento no encontrado');
  });
});
