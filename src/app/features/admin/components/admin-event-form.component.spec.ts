import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminEventFormComponent } from './admin-event-form.component';
import { EventStatus, type City, type Event } from '../../../core/models';
import { APP_CONFIG } from '../../../core/config/app.config';

const cities: City[] = [{ id: 1, code: 'SCL', name: 'Santiago' }];

const existingEvent: Event = {
  id: 42,
  code: 'EVT-42',
  cityId: 1,
  cityName: 'Santiago',
  name: 'Jazz Fest',
  venue: 'Teatro',
  capacity: 200,
  ticketsSold: 10,
  artist: 'Cuarteto',
  eventDate: new Date(2026, 7, 15),
  eventTime: '20:30',
  price: 18000,
  featured: true,
  status: EventStatus.ON_SALE,
};

describe('AdminEventFormComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminEventFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('validates empty form and creates a new event', () => {
    const fixture = TestBed.createComponent(AdminEventFormComponent);
    fixture.componentRef.setInput('cities', cities);
    const savedSpy = vi.fn();
    fixture.componentInstance.saved.subscribe(savedSpy);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(el.textContent).toContain('Completa todos los campos obligatorios');

    const setVal = (sel: string, val: string) => {
      const input = el.querySelector<HTMLInputElement>(sel)!;
      input.value = val;
      input.dispatchEvent(new Event('input'));
    };
    setVal('#ev-name', 'Nuevo Show');
    setVal('#ev-artist', 'Banda Indie');
    setVal('#ev-venue', 'Sala Central');

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    const req = httpMock.expectOne(APP_CONFIG.EVENTS_ENDPOINT);
    expect(req.request.method).toBe('POST');
    req.flush({ ...existingEvent, id: 99, name: 'Nuevo Show' });

    expect(savedSpy).toHaveBeenCalledTimes(1);
  });

  it('prefills and updates an existing event', () => {
    const fixture = TestBed.createComponent(AdminEventFormComponent);
    fixture.componentRef.setInput('cities', cities);
    fixture.componentRef.setInput('editingEvent', existingEvent);
    const savedSpy = vi.fn();
    fixture.componentInstance.saved.subscribe(savedSpy);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Editar Evento');

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    const req = httpMock.expectOne(`${APP_CONFIG.EVENTS_ENDPOINT}/42`);
    expect(req.request.method).toBe('PUT');
    req.flush(existingEvent);

    expect(savedSpy).toHaveBeenCalledTimes(1);
  });
});
