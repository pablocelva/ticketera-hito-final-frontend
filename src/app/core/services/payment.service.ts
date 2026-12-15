import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { APP_CONFIG } from '../config/app.config';

export interface InitPaymentItem {
  eventId: number;
  quantity: number;
}

export interface InitPaymentRequest {
  eventId: number;
  customerName: string;
  customerEmail: string;
  quantity: number;
  returnUrl: string;
  items?: InitPaymentItem[];
}

export interface InitPaymentResponse {
  paymentId: string;
  buyOrder: string;
  token: string;
  redirectUrl: string;
  amount: number;
}

export interface ConfirmPaymentResponse {
  paymentId: string;
  buyOrder: string;
  status: 'INITIATED' | 'AUTHORIZED' | 'REJECTED' | 'ABORTED' | 'EXPIRED' | 'REFUNDED';
  amount: number;
  quantity: number;
  authorizationCode: string | null;
  paymentTypeCode: string | null;
  cardLast4: string | null;
  orderId: string | null;
}

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly http = inject(HttpClient);

  initPayment(payload: InitPaymentRequest): Observable<InitPaymentResponse> {
    return this.http.post<InitPaymentResponse>(`${APP_CONFIG.PAYMENTS_ENDPOINT}/init`, payload);
  }

  confirmPayment(token: string): Observable<ConfirmPaymentResponse> {
    return this.http.post<ConfirmPaymentResponse>(`${APP_CONFIG.PAYMENTS_ENDPOINT}/confirm`, {
      token,
    });
  }

  abortPayment(token: string): Observable<ConfirmPaymentResponse> {
    return this.http.post<ConfirmPaymentResponse>(`${APP_CONFIG.PAYMENTS_ENDPOINT}/abort`, {
      token,
    });
  }

  redirectToWebpay(redirectUrl: string, token: string): void {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = redirectUrl;

    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'token_ws';
    input.value = token;

    form.appendChild(input);
    document.body.appendChild(form);
    form.submit();
  }
}
