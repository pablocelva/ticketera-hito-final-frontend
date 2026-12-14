import { environment } from '../../../environments/environment';

export const APP_CONFIG = {
  EVENTS_ENDPOINT: '/api/v1/events',
  BOOKINGS_ENDPOINT: '/api/v1/orders',
  CITIES_ENDPOINT: '/api/v1/cities',
  LOGIN_ENDPOINT: '/api/v1/auth/login',
  PAYMENTS_ENDPOINT: '/api/v1/payments',
  GOOGLE_CLIENT_ID: environment.googleClientId,
  SIMULATED_NETWORK_DELAY_MS: 0,
  CURRENCY_LOCALE: 'es-CL',
  CURRENCY_CODE: 'CLP',
} as const;
