import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { PaymentReturnComponent } from './payment-return.component';
import { APP_CONFIG } from '../../core/config/app.config';

describe('PaymentReturnComponent', () => {
  let httpMock: HttpTestingController;

  function setup(queryParams: Record<string, string>) {
    TestBed.configureTestingModule({
      imports: [PaymentReturnComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap(queryParams) } },
        },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
    return TestBed.createComponent(PaymentReturnComponent);
  }

  afterEach(() => {
    httpMock?.verify();
  });

  it('confirms token_ws and displays approved receipt', () => {
    const fixture = setup({ token_ws: 'tok-ok' });
    fixture.detectChanges();

    const req = httpMock.expectOne(`${APP_CONFIG.PAYMENTS_ENDPOINT}/confirm`);
    req.flush({
      paymentId: 'p-1',
      buyOrder: 'TK-999',
      status: 'AUTHORIZED',
      amount: 30000,
      quantity: 2,
      authorizationCode: 'AUTH-123',
      paymentTypeCode: 'VD',
      cardLast4: '6623',
      orderId: 'ord-1',
    });

    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('¡Pago Confirmado!');
    expect(text).toContain('TK-999');
    expect(text).toContain('6623');
  });

  it('aborts when TBK_TOKEN is received', () => {
    const fixture = setup({ TBK_TOKEN: 'tok-abort' });
    fixture.detectChanges();

    const req = httpMock.expectOne(`${APP_CONFIG.PAYMENTS_ENDPOINT}/abort`);
    req.flush({
      paymentId: 'p-2',
      buyOrder: 'TK-888',
      status: 'ABORTED',
      amount: 15000,
      quantity: 1,
      authorizationCode: null,
      paymentTypeCode: null,
      cardLast4: null,
      orderId: null,
    });

    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Pago Anulado');
  });
});
