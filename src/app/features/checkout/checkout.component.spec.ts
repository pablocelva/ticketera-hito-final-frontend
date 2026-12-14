import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CheckoutComponent } from './checkout.component';
import { CartService } from '../../core/services/cart.service';
import { PaymentService } from '../../core/services/payment.service';
import { EventStatus, type Event } from '../../core/models';
import { APP_CONFIG } from '../../core/config/app.config';

const sampleEvent: Event = {
  id: 1,
  code: 'EVT-1',
  cityId: 1,
  cityName: 'Santiago',
  name: 'Jazz Night',
  venue: 'Teatro',
  capacity: 100,
  ticketsSold: 10,
  artist: 'Trío',
  eventDate: new Date(2026, 11, 20),
  eventTime: '20:00',
  price: 15000,
  featured: true,
  status: EventStatus.ON_SALE,
};

describe('CheckoutComponent', () => {
  let httpMock: HttpTestingController;
  let cartService: CartService;
  let paymentService: PaymentService;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [CheckoutComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
    cartService = TestBed.inject(CartService);
    paymentService = TestBed.inject(PaymentService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('shows empty state when cart is empty', () => {
    const fixture = TestBed.createComponent(CheckoutComponent);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'No tienes entradas en tu carrito',
    );
  });

  it('initiates Webpay payment and redirects when form is valid', () => {
    cartService.addEvent(sampleEvent, 2);
    const redirectSpy = vi.spyOn(paymentService, 'redirectToWebpay').mockImplementation(() => {});

    const fixture = TestBed.createComponent(CheckoutComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const nameInput = el.querySelector<HTMLInputElement>('#checkout-name')!;
    const emailInput = el.querySelector<HTMLInputElement>('#checkout-email')!;
    nameInput.value = 'Ana Pérez';
    nameInput.dispatchEvent(new Event('input'));
    emailInput.value = 'ana@test.com';
    emailInput.dispatchEvent(new Event('input'));

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));

    const req = httpMock.expectOne(`${APP_CONFIG.PAYMENTS_ENDPOINT}/init`);
    expect(req.request.method).toBe('POST');
    req.flush({
      paymentId: 'p-1',
      buyOrder: 'TK-1',
      token: 'tok-123',
      redirectUrl: 'https://webpay.test/pay',
      amount: 30000,
    });

    expect(redirectSpy).toHaveBeenCalledWith('https://webpay.test/pay', 'tok-123');
  });
});
