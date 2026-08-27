export const APP_CONFIG = {
  EVENTS_ENDPOINT: '/api/v1/events',
  BOOKINGS_ENDPOINT: '/api/v1/orders',
  CITIES_ENDPOINT: '/api/v1/cities',
  FALLBACK_EVENTS_URL: './data/events.json',
  SIMULATED_NETWORK_DELAY_MS: 0,
  CURRENCY_LOCALE: 'es-CL',
  CURRENCY_CODE: 'CLP',
} as const;