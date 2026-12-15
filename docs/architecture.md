# Arquitectura — Ticketera Frontend (Angular 21 LTS)

[← Volver al README](../README.md)

## 1. Principios de Diseño
- **Standalone + Zoneless:** Sin `NgModules` ni `zone.js`. Toda la reactividad se apoya en **Signals** (`signal`, `computed`, `effect`) y `ChangeDetectionStrategy.OnPush`.
- **Separación por responsabilidades:**
  - `core/`: estado global singleton, acceso a APIs REST, interceptores, guards y modelos de dominio.
  - `shared/`: componentes presentacionales reutilizables, pipes y utilidades puras.
  - `features/`: módulos funcionales independientes cargados bajo demanda (*lazy loading*).

---

## 2. Estructura Detallada del Proyecto (`src/`)

```text
src/
├── index.html                                    # Shell HTML, SEO, Open Graph, Google Identity Services
├── main.ts                                       # Bootstrap de la aplicación Angular
├── styles.css                                    # Tailwind CSS v4, tema oscuro neon-violet y @media print
├── environments/
│   ├── environment.ts                            # Configuración de producción (googleClientId)
│   └── environment.development.ts                # Configuración de desarrollo (fileReplacements en angular.json)
└── app/
    ├── app.ts / app.html / app.css               # Layout raíz (Header, Carrito, RouterOutlet, Footer, Modales, Toasts)
    ├── app.config.ts                             # Providers globales: Router, HttpClient, authInterceptor, AppInitializer
    ├── app.routes.ts                             # Definición de rutas lazy-loaded, Guards y títulos dinámicos
    │
    ├── core/                                     # Capa singleton y contratos de dominio
    │   ├── config/
    │   │   └── app.config.ts                     # Endpoints REST (/api/v1/*), moneda CLP y GOOGLE_CLIENT_ID
    │   ├── guards/
    │   │   └── auth.guard.ts                     # authGuard (sesión activa) y adminGuard (ROLE_ADMIN)
    │   ├── interceptors/
    │   │   └── auth.interceptor.ts               # Adjunta Bearer JWT y ejecuta silent refresh automático ante 401
    │   ├── models/
    │   │   ├── event.model.ts                    # Event, EventStatus
    │   │   ├── booking.model.ts                  # Booking, BookingStatus, CreateBookingRequest
    │   │   ├── city.model.ts                     # City, CreateCityPayload, UpdateCityPayload
    │   │   ├── user.model.ts                     # User, AuthResponse, UserTicket
    │   │   └── index.ts                          # Barrel export de modelos
    │   └── services/
    │       ├── auth.service.ts                   # Sesión en memoria (Signals), login, register, Google OIDC, refresh y logout
    │       ├── cart.service.ts                   # Carrito de compras con Signals y persistencia ligera en sessionStorage
    │       ├── event.service.ts                  # CRUD de eventos y ciudades, getEventById y getMyTickets
    │       ├── booking.service.ts                # Creación de órdenes directas y mapeo de errores HTTP
    │       ├── payment.service.ts                # Flujo Webpay Plus: init, confirm, abort y redirección POST token_ws
    │       └── toast.service.ts                  # Cola de notificaciones globales con auto-cierre (Signals)
    │
    ├── shared/                                   # Piezas reutilizables desacopladas de features
    │   ├── components/
    │   │   ├── auth-modal/auth-modal.component.ts          # Modal accesible de Login, Registro y Google Sign-In
    │   │   ├── cart-drawer/cart-drawer.component.ts        # Drawer lateral del carrito con controles - / +
    │   │   ├── footer/footer.component.ts                  # Pie de página institucional con sellos de seguridad
    │   │   ├── loading-skeleton/loading-skeleton.component.ts # Skeleton de carga para cartelera
    │   │   ├── not-found/not-found.component.ts            # Página de error 404
    │   │   ├── state-views/state-views.component.ts        # Estados vacíos y de error con acción de reintento
    │   │   └── toast-container/toast-container.component.ts # Contenedor global de toasts (aria-live)
    │   ├── pipes/
    │   │   ├── price.pipe.ts                     # Pipe | clpPrice (formato moneda CLP)
    │   │   └── event-date.pipe.ts                # Pipe | eventDate (fecha legible en español)
    │   └── utils/
    │       ├── currency.utils.ts                 # formatPrice() con Intl.NumberFormat
    │       ├── date.utils.ts                     # formatDate() y parseEventDate()
    │       ├── event-filter.utils.ts             # Filtros, ordenamiento y etiquetas de EventStatus
    │       └── validation.utils.ts               # Validadores puros (email, enteros positivos, rangos)
    │
    └── features/                                 # Vistas cargadas bajo demanda (lazy loading)
        ├── events/
        │   ├── event-board.component.ts          # Cartelera principal, rotación de banner y filtros en URL
        │   ├── event-detail.component.ts         # Vista de detalle de evento (/events/:id)
        │   └── components/
        │       ├── featured-banner.component.ts  # Hero destacado (fetchpriority="high" para LCP)
        │       ├── event-toolbar.component.ts    # Barra de búsqueda, ciudad, estado y ordenamiento
        │       ├── event-card.component.ts       # Tarjeta de evento (loading="lazy")
        │       └── booking-form.component.ts     # Formulario reactivo de reserva / pago
        ├── checkout/
        │   └── checkout.component.ts             # Checkout dedicado en 2 columnas con Webpay Plus
        ├── payment/
        │   └── payment-return.component.ts       # Retorno de Webpay (/payment/return): confirm, abort y comprobante
        ├── profile/
        │   └── user-profile.component.ts         # Bóveda de Entradas Digitales enriquecida + impresión limpia
        └── admin/
            ├── admin-board.component.ts          # Dashboard de administración de eventos y ciudades
            └── components/
                ├── admin-event-form.component.ts # Formulario reactivo para crear y editar eventos
                └── admin-city-manager.component.ts # Gestión CRUD de ciudades
```

---

## 3. Routing y Seguridad

| Ruta | Componente | Guard | Carga |
| :--- | :--- | :--- | :--- |
| `/` | `EventBoardComponent` | Pública | Lazy |
| `/events/:slug` | `EventDetailComponent` | Pública | Lazy |
| `/checkout` | `CheckoutComponent` | Pública | Lazy |
| `/payment/return` | `PaymentReturnComponent` | Pública | Lazy |
| `/profile/upcoming`, `/profile/past` | `UserProfileComponent` | `authGuard` | Lazy |
| `/admin` | `AdminBoardComponent` | `adminGuard` | Lazy |
| `**` | `NotFoundComponent` (404) | Pública | Lazy |

- **`authInterceptor`:** Adjunta `Authorization: Bearer <token>` en peticiones `/api/**` y realiza *silent refresh* ante `401` (ver [auth-and-security.md](./auth-and-security.md)).
- **Proxy de desarrollo:** `proxy.conf.json` redirige `/api` hacia `http://localhost:8081`.

---

## 4. Gestión de Estado con Signals
- **`AuthService`:** `user`, `token`, `isAuthenticated` e `isAdmin` viven exclusivamente en memoria (Signals) y se restauran al iniciar vía `provideAppInitializer`.
- **`CartService`:** `item`, `drawerOpen`, `totalItems` y `totalPrice` como Signals reactivos compartidos entre Header, `CartDrawer`, `EventBoard`, `EventDetail`, `Checkout` y `PaymentReturn`.
- **`EventBoardComponent`:** mantiene `events`, `filter`, `loading` y `error` como Signals locales y deriva `filteredEvents`, `activeBannerEvent`, `availableCities` y `availableStatuses` con `computed()`, sincronizando filtros con los *query params* de la URL.
