import { describe, expect, it } from 'vitest';
import { APP_CONFIG } from './app.config';

describe('APP_CONFIG', () => {
  it('exposes the expected backend endpoints and currency settings', () => {
    expect(APP_CONFIG.EVENTS_ENDPOINT).toBe('/api/v1/events');
    expect(APP_CONFIG.BOOKINGS_ENDPOINT).toBe('/api/v1/orders');
    expect(APP_CONFIG.CITIES_ENDPOINT).toBe('/api/v1/cities');
    expect(APP_CONFIG.LOGIN_ENDPOINT).toBe('/api/v1/auth/login');
    expect(APP_CONFIG.CURRENCY_LOCALE).toBe('es-CL');
    expect(APP_CONFIG.CURRENCY_CODE).toBe('CLP');
  });
});
