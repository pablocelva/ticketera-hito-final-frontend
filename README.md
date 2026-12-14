# Ticketera · Plataforma Web (Angular 21 LTS)

![Angular](https://img.shields.io/badge/Angular-21.2_LTS-DD0031?style=for-the-badge&logo=angular&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-4.1-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-11-F69220?style=for-the-badge&logo=pnpm&logoColor=white)
![Zoneless](https://img.shields.io/badge/Change_Detection-Zoneless_%2B_Signals-8B5CF6?style=for-the-badge)

Aplicación web SPA para **Ticketera**, plataforma de venta de entradas para eventos musicales independientes. Nacida a partir de un proyecto académico en Vanilla TypeScript (`v1.0.0-vanilla-ts`) y evolucionada como producto de portafolio a **Angular 21 LTS**, aplica arquitectura modular por *features*, **Standalone Components**, **Signals**, **Reactive Forms**, **Zoneless**, **Guards** e **Interceptors** funcionales, carrito lateral + `/checkout` con **Webpay Plus** y **~85% de cobertura** (62 tests en Vitest).

---

## Inicio Rápido

### Prerrequisitos
- **Node.js** `>= 22` (probado con `v24.x`)
- **pnpm** `>= 10`
- **Backend Spring Boot:** [ticketera-hito-final-backend](https://github.com/pablocelva/ticketera-hito-final-backend) corriendo en `http://localhost:8081`.

### Integración Fullstack (Backend + Frontend)
1. Clona y levanta el backend siguiendo las instrucciones de [ticketera-hito-final-backend](https://github.com/pablocelva/ticketera-hito-final-backend) (`docker compose up -d db` y `./mvnw spring-boot:run`).
2. En el `.env` del backend, asegúrate de permitir el origen de Angular:
   ```env
   CORS_ALLOWED_ORIGINS=http://localhost:4200,http://localhost:5173
   ```
3. Levanta este frontend con `pnpm start` (`http://localhost:4200`). El archivo `proxy.conf.json` redirige automáticamente todas las peticiones `/api/**` hacia `http://localhost:8081`.

### Scripts principales
```bash
# Instalar dependencias
pnpm install

# Levantar servidor de desarrollo (http://localhost:4200 con proxy a :8081)
pnpm start

# Compilar build de producción (dist/ticketera-frontend)
pnpm build

# Ejecutar tests unitarios e integración (Vitest)
pnpm test

# Ejecutar tests en modo watch
pnpm run test:watch

# Ejecutar tests con reporte de cobertura (v8)
pnpm run coverage
```

---

## Arquitectura

La aplicación sigue una arquitectura modular orientada a *features* con separación clara entre núcleo, utilidades compartidas y vistas con *lazy loading*:

```text
src/app/
├── core/                 # Capa singleton y contratos de dominio
│   ├── config/           # Endpoints REST y configuración regional (CLP)
│   ├── guards/           # authGuard y adminGuard (funcionales)
│   ├── interceptors/     # authInterceptor (Bearer JWT automático)
│   ├── models/           # Event, Booking, City, User, UserTicket
│   └── services/         # AuthService (Signals), EventService, BookingService
├── shared/               # Piezas reutilizables sin acoplamiento a features
│   ├── components/       # Footer, AuthModal, LoadingSkeleton, StateView
│   ├── pipes/            # clpPrice, eventDate
│   └── utils/            # currency, date, event-filter, validation
└── features/             # Vistas cargadas bajo demanda (lazy loading)
    ├── events/           # Cartelera pública, banner, filtros, cards y detalle (/events/:id)
    ├── checkout/         # Checkout dedicado con pago obligatorio vía Webpay Plus
    ├── payment/          # Retorno y confirmación de Webpay (/payment/return)
    ├── profile/          # Vista "Mis Entradas" (protegida por authGuard)
    └── admin/            # Panel admin de eventos y ciudades (protegido por adminGuard)
```

> Ver detalles técnicos y decisiones de diseño en [docs/architecture.md](./docs/architecture.md).

---

## Estrategias de Desarrollo y Calidad

- **Angular moderno:** Standalone Components (sin `NgModules`), inyección con `inject()`, `input()` / `output()` basados en signals, control flow nativo (`@if`, `@for` con `track`) y `ChangeDetectionStrategy.OnPush` en modo **Zoneless**.
- **Rendimiento:** *Lazy loading* por ruta (`/`, `/profile`, `/admin`), `fetchpriority="high"` en el banner destacado (LCP) y `loading="lazy"` en las tarjetas de eventos.
- **Accesibilidad (a11y):** Landmarks semánticos (`<header>`, `<nav>`, `<main>`, `<footer>`), formularios con `<label>` explícitos, `role="dialog"` con cierre por `Escape` en modales, y regiones `aria-live="polite"` para estados de carga y errores.
- **Evolución documentada:** La entrega original del curso en Vanilla TS + Vite se conserva íntegra en la rama `v1-vanilla-ts` y el tag `v1.0.0-vanilla-ts`.

> Ver comparativa y decisiones de migración en [docs/migration-v1-to-v2.md](./docs/migration-v1-to-v2.md).

---

## Testing

La suite usa **Vitest** integrado con `@angular/build:unit-test`, `TestBed` y `HttpTestingController`:

- **Unitarios:** Utilidades puras (`currency`, `date`, `event-filter`, `validation`), pipes (`clpPrice`, `eventDate`) y configuración.
- **Servicios e infraestructura:** `AuthService`, `EventService`, `BookingService`, `authInterceptor`, `authGuard` y `adminGuard`.
- **Integración de componentes:** `App`, `EventBoardComponent`, `BookingFormComponent` y `AdminBoardComponent`.
- **Cobertura:** Reporte nativo con `@vitest/coverage-v8` vía `pnpm run coverage`.

> Ver estrategia completa y roadmap E2E en [docs/testing.md](./docs/testing.md).

---

## Documentación Detallada

| Guía | Contenido |
| :--- | :--- |
| [docs/architecture.md](./docs/architecture.md) | Estructura de carpetas, flujo de estado con Signals, routing y seguridad |
| [docs/testing.md](./docs/testing.md) | Pirámide de tests, comandos, coverage y roadmap de pruebas E2E |
| [docs/migration-v1-to-v2.md](./docs/migration-v1-to-v2.md) | Evolución desde `v1.0.0-vanilla-ts` a Angular 21 LTS |
| [docs/webpay.md](./docs/webpay.md) | Pasarela de pagos Webpay Plus: flujo en Angular, contratos REST y tarjetas de prueba Sandbox |
| [docs/auth-and-security.md](./docs/auth-and-security.md) | Seguridad: Access Token en memoria, Silent Refresh (`HttpOnly`), Google OIDC y roadmap BFF |
