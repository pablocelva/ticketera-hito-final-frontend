import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AdminBoardComponent } from './admin-board.component';
import { APP_CONFIG } from '../../core/config/app.config';

const mockCities = [{ id: 1, code: 'SCL', name: 'Santiago' }];
const mockEvents = [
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
];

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

  function flushInitialLoad() {
    httpMock.match(APP_CONFIG.CITIES_ENDPOINT).forEach((req) => req.flush(mockCities));
    httpMock.expectOne(APP_CONFIG.EVENTS_ENDPOINT).flush(mockEvents);
  }

  it('loads events and cities, opens create/edit forms, and deletes an event', () => {
    const fixture = TestBed.createComponent(AdminBoardComponent);
    fixture.detectChanges();
    flushInitialLoad();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Festival Indie');
    expect(el.textContent).toContain('Santiago');

    // Open create form
    const newBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Nuevo Evento'),
    )!;
    newBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('#admin-event-form-title')?.textContent).toContain('Nuevo Evento');

    // Close form
    el.querySelector<HTMLButtonElement>('[aria-label="Cerrar editor de evento"]')!.click();
    fixture.detectChanges();
    expect(el.querySelector('#admin-event-form-title')).toBeNull();

    // Open edit form
    const editBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Editar'),
    )!;
    editBtn.click();
    fixture.detectChanges();
    expect(el.querySelector('#admin-event-form-title')?.textContent).toContain('Editar Evento');

    // Delete event
    const deleteBtn = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Eliminar'),
    )!;
    deleteBtn.click();
    const delReq = httpMock.expectOne(`${APP_CONFIG.EVENTS_ENDPOINT}/1`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush(null);

    // Reload after delete
    flushInitialLoad();
    fixture.detectChanges();
    expect(el.textContent).toContain('eliminado');
  });

  it('creates and deletes a city via AdminCityManagerComponent', () => {
    const fixture = TestBed.createComponent(AdminBoardComponent);
    fixture.detectChanges();
    flushInitialLoad();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const codeInput = el.querySelector<HTMLInputElement>('[aria-label="Código de ciudad"]')!;
    const nameInput = el.querySelector<HTMLInputElement>('[aria-label="Nombre de ciudad"]')!;
    codeInput.value = 'VAL';
    codeInput.dispatchEvent(new Event('input'));
    nameInput.value = 'Valparaíso';
    nameInput.dispatchEvent(new Event('input'));

    const cityForm = codeInput.closest('form')!;
    cityForm.dispatchEvent(new Event('submit'));

    const postCity = httpMock.expectOne(APP_CONFIG.CITIES_ENDPOINT);
    expect(postCity.request.method).toBe('POST');
    postCity.flush({ id: 2, code: 'VAL', name: 'Valparaíso' });
    flushInitialLoad();
    fixture.detectChanges();

    // Delete city
    el.querySelector<HTMLButtonElement>('[aria-label="Eliminar ciudad Santiago"]')!.click();
    const delCity = httpMock.expectOne(`${APP_CONFIG.CITIES_ENDPOINT}/1`);
    expect(delCity.request.method).toBe('DELETE');
    delCity.flush(null);
    flushInitialLoad();
  });
});
