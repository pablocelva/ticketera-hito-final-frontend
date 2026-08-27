import { describe, it, expect } from 'vitest';
import { APP_CONFIG } from '../../src/config/app.config';

describe('APP_CONFIG', () => {
  it('expone los endpoints y desactiva el delay', () => {
    expect(APP_CONFIG.EVENTS_ENDPOINT).toBe('/api/v1/events');
    expect(APP_CONFIG.BOOKINGS_ENDPOINT).toBe('/api/v1/orders');
    expect(APP_CONFIG.CITIES_ENDPOINT).toBe('/api/v1/cities');
    expect(APP_CONFIG.SIMULATED_NETWORK_DELAY_MS).toBe(0);
  });
});