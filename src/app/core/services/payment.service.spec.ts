import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { PaymentService } from './payment.service';
import { APP_CONFIG } from '../config/app.config';

describe('PaymentService', () => {
  let service: PaymentService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(PaymentService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('initiates, confirms, and aborts payments via /api/v1/payments', async () => {
    const initP = firstValueFrom(
      service.initPayment({
        eventId: 1,
        customerName: 'Ana',
        customerEmail: 'ana@test.com',
        quantity: 2,
        returnUrl: 'http://localhost:4200/payment/return',
      }),
    );
    const initReq = httpMock.expectOne(`${APP_CONFIG.PAYMENTS_ENDPOINT}/init`);
    expect(initReq.request.method).toBe('POST');
    initReq.flush({
      paymentId: 'p-1',
      buyOrder: 'TK-1',
      token: 'tok-1',
      redirectUrl: 'https://webpay.test/pay',
      amount: 30000,
    });
    expect((await initP).token).toBe('tok-1');

    const confirmP = firstValueFrom(service.confirmPayment('tok-1'));
    const confirmReq = httpMock.expectOne(`${APP_CONFIG.PAYMENTS_ENDPOINT}/confirm`);
    confirmReq.flush({ paymentId: 'p-1', buyOrder: 'TK-1', status: 'AUTHORIZED', amount: 30000, quantity: 2 });
    expect((await confirmP).status).toBe('AUTHORIZED');

    const abortP = firstValueFrom(service.abortPayment('tok-1'));
    const abortReq = httpMock.expectOne(`${APP_CONFIG.PAYMENTS_ENDPOINT}/abort`);
    abortReq.flush({ paymentId: 'p-1', buyOrder: 'TK-1', status: 'ABORTED', amount: 30000, quantity: 2 });
    expect((await abortP).status).toBe('ABORTED');
  });
});
