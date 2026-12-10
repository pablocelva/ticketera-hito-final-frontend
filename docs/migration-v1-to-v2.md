# Migración v1 (Vanilla TS) → v2 (Angular 21 LTS)

La versión original entregada como hito final del curso se conserva intacta en la rama `v1-vanilla-ts` y el tag `v1.0.0-vanilla-ts`.

## Principales Mejoras Arquitectónicas

| Área | v1 (Vanilla TS + Vite) | v2 (Angular 21 LTS) |
| :--- | :--- | :--- |
| **Entrada / Routing** | Dos HTML separados (`index.html`, `admin.html`) | SPA unificada con `Router` + *lazy loading* + `authGuard`/`adminGuard` |
| **Formularios** | Validación manual y manipulación directa del DOM | **Reactive Forms** declarativos (`AuthModal`, `BookingForm`, `AdminEventForm`, `AdminCityManager`) |
| **HTTP y Auth** | `fetch` manual con headers repetidos en cada servicio | `HttpClient` + `authInterceptor` funcional centralizado |
| **Estado y UI** | Re-renderizado manual por `innerHTML` | **Signals** (`signal`, `computed`) + **Zoneless** + `OnPush` |
| **Panel Admin** | 2 archivos grandes (~1.300 líneas combinadas) | 3 componentes enfocados y testeables (`AdminBoard`, `AdminEventForm`, `AdminCityManager`) |
| **Reutilización** | — | `models/`, `config/` y `utils/` migrados casi intactos |
