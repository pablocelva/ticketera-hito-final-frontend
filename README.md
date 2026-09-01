# Ticketera - Frontend de Venta de Entradas (Hito Final)

![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8.2.0-646CFF?logo=vite&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind%20CSS-4.3.3-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Runtime-339933?logo=nodedotjs&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-4.1.10%2B-6E9F18?logo=vitest&logoColor=white)
![JSDOM](https://img.shields.io/badge/entorno-JSDOM-3E4348?logo=jsdom&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-API%20REST-6DB33F?logo=spring&logoColor=white)
![Tests](https://img.shields.io/badge/tests-225%2F225-25A162?logo=vitest&logoColor=white)
![Cobertura](https://img.shields.io/badge/cobertura-100%25-brightgreen)

Plataforma interactiva de venta de entradas para eventos independientes: consulta la cartelera,
explora el evento destacado, reserva entradas en línea y administra los eventos desde `/admin`.

Es el frontend del proyecto integrador del **Hito Final**. Consume la **API REST real del backend
Spring Boot** (`ticketera-backend`): la cartelera proviene de PostgreSQL, los nombres de ciudad se
resuelven con `GET /api/v1/cities` y las reservas se crean con `POST /api/v1/orders`. Ya **no existe
mock API ni fuente de datos local de respaldo** (fases anteriores de Hito 2).

## Links del proyecto

- **Repositorio Backend (Spring Boot + PostgreSQL):** [Link](https://github.com/pablocelva/ticketera-hito-final-backend)
- **Despliegue en Netlify:** [Link](https://ticketera-hito-2.netlify.app/)

Repositorios que sirven de base a este proyecto:

- **Hito 1** (núcleo inicial de la ticketera): [hito1-ticketera](https://github.com/pablocelva/hito1-ticketera)
- **Hito 2** (frontend inicial con typescript): [hito2-ticketera-frontend](https://github.com/pablocelva/hito2-ticketera-frontend)
- **Hito 3** (refactor DDD / Clean-Hexagonal): [hito3-backend-domain-driven-design](https://github.com/pablocelva/hito3-backend-domain-driven-design)
- **Hito 4** (refactor con Spring Boot y Swagger): [hito4-backend-spring-boot](https://github.com/pablocelva/hito4-backend-spring-boot)

> Nota: la app en Netlify es una demo estática. Para que cargue la cartelera real, el backend debe
> estar publicado y su `allowedOrigins` de CORS debe incluir el origen de Netlify.

## Integración con el backend

- Endpoints consumidos: `GET /api/v1/events`, `GET /api/v1/cities`, `POST /api/v1/orders`,
  `GET /api/v1/events/{id}/tickets`, `POST /api/v1/auth/login` (login del panel admin) y, desde el
  panel admin, `POST /api/v1/events` / `PUT /api/v1/events/{id}`,
  **`POST /api/v1/cities` / `PUT /api/v1/cities/{id}` / `DELETE /api/v1/cities/{id}`**.
- **Catálogo, creación de reservas y `POST /api/v1/auth/login` son rutas públicas** (`permitAll()`
  en `SecurityConfig`); el resto del admin está protegido con **JWT** (rol `ROLE_ADMIN`, token
  `Bearer`) y las mutaciones requieren autenticación.
- **CORS:** el backend habilita `GET/POST/PUT/DELETE` en `/api/**` para los orígenes configurados
  en `allowedOrigins`.
- **En desarrollo**, Vite proxea `/api` → `http://localhost:8081` (sin problemas de CORS local).

| Método | Endpoint | Respuesta |
|---|---|---|
| `GET` | `/api/v1/events` | Cartelera (`200`, array de `EventResponse`) |
| `GET` | `/api/v1/cities` | Ciudades (`200`, array `{ id, code, name }`) |
| `POST` | `/api/v1/orders` | Reserva (`201` / `400` payload inválido / `404` evento inexistente / `422` sin stock) |
| `POST` | `/api/v1/auth/login` | Login admin (`200` token JWT / `401` credenciales inválidas) |
| `POST` | `/api/v1/events` | Crear evento (`201`; requiere `Bearer` de admin) |
| `PUT` | `/api/v1/events/{id}` | Actualizar evento (`200`; requiere `Bearer` de admin) |
| `POST` | `/api/v1/cities` | Crear ciudad (`201`; requiere `Bearer` de admin) |
| `PUT` | `/api/v1/cities/{id}` | Actualizar ciudad (`200`; requiere `Bearer` de admin) |
| `DELETE` | `/api/v1/cities/{id}` | Eliminar ciudad (`204`; requiere `Bearer` de admin) |

| Método | Endpoint | Respuesta |
|---|---|---|
| `GET` | `/api/v1/events` | Cartelera (`200`, array de `EventResponse`) |
| `GET` | `/api/v1/cities` | Ciudades (`200`, array `{ id, code, name }`) |
| `POST` | `/api/v1/orders` | Reserva (`201` / `400` payload inválido / `404` evento inexistente / `422` sin stock) |
| `POST` | `/api/v1/events` | Crear evento (`201`; requiere Basic del administrador) |
| `PUT` | `/api/v1/events/{id}` | Actualizar evento (`200`; requiere Basic del administrador) |
| `POST` | `/api/v1/cities` | Crear ciudad (`201`; requiere Basic del administrador) |
| `PUT` | `/api/v1/cities/{id}` | Actualizar ciudad (`200`; requiere Basic del administrador) |
| `DELETE` | `/api/v1/cities/{id}` | Eliminar ciudad (`204`; requiere Basic del administrador) |

Prueba rápida del contrato real:

```bash
curl http://localhost:8081/api/v1/events
curl -X POST http://localhost:8081/api/v1/orders -H "Content-Type: application/json" \
  -d '{"eventId":1,"customerName":"Ana","customerEmail":"ana@mail.com","quantity":2,"unitPrice":45000}'
```

## Tecnologías

- **TypeScript Vanilla** — tipado estricto, cero `any` (type guards con `unknown`)
- **Vite** — bundler y servidor de desarrollo (con proxy de `/api` → `:8081`)
- **Tailwind CSS v4** — estilos utilitarios (plugin de Vite)
- **Módulos nativos ES** — `import`/`export` sin frameworks de UI
- **Lucide** — iconos SVG
- **Vitest + jsdom** — tests unitarios y de componentes (cobertura con `@vitest/coverage-v8`)
- **Backend integrado** — Spring Boot REST + PostgreSQL (ver [README del backend](https://github.com/pablocelva/ticketera-hito-final-backend))

## Requisitos

- **Node.js ≥ 20.19** (lo exige Vite 8; recomendado 22.x)
- **pnpm** (o npm)
- Para la integración completa: **Docker** (PostgreSQL) y **JDK 21** (backend). Ver los pasos en el
  README del backend.

## Estructura del repositorio

```
ticketera-frontend/
├── README.md
├── package.json
├── tsconfig.json
├── vite.config.ts            # Tailwind plugin, proxy /api → :8081, multi-entry (main + admin), Vitest
├── index.html                # página pública (cartelera + reservas)
├── admin.html                # página de administración (/admin)
├── public/
│   ├── images/               # imágenes de los artistas + placeholder.svg
│   ├── icons.svg
│   └── favicon.svg
├── src/
│   ├── main.ts               # bootstrap asíncrono (Top-Level Await) — página pública
│   ├── main-admin.ts         # bootstrap del panel admin (gate de login)
│   ├── config/app.config.ts  # endpoints, moneda, delay simulado
│   ├── models/               # interfaces + enums (Event, Booking, **City**, ...)
│   ├── services/             # fetch asíncrono + parseo tipado (+ admin/auth)
│   ├── views/
│   │   ├── eventBoard.view.ts # cartelera pública
│   │   └── adminBoard.view.ts # grilla admin + editor de eventos
│   ├── components/           # EventCard, FeaturedBanner, BookingForm, skeletons, states, EventToolbar, Footer, AdminPanel
│   ├── utils/                # fechas, moneda, iconos, validaciones, filtros
│   └── styles/global.css     # tema y animaciones (Tailwind v4)
└── tests/                    # 21 archivos: utils, config, services, components, views
```

## Instalación y ejecución

```bash
# 1) Backend real (Spring Boot + PostgreSQL) — terminal 1
cd ../ticketera-backend
docker compose up -d          # PostgreSQL
./mvnw spring-boot:run        # http://localhost:8081

# 2) Frontend — terminal 2
pnpm install
pnpm run dev                  # http://localhost:5173 (proxy /api → :8081)
```

Si el backend no está disponible, la app muestra el **estado de error con botón "Reintentar"**: no
existe fallback local con datos simulados.

## Contrato de datos

### `City` (`src/models/city.ts`)

Modelo de ciudad para la gestión del panel de administración:

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | `number` | Identificador de la ciudad (autogenerado por el backend) |
| `code` | `string` | Código único (2-5 letras mayúsculas, ej. `LIM`, `BOG`) |
| `name` | `string` | Nombre legible de la ciudad |

Payloads para mutaciones (requieren `Bearer` de admin, rol `ROLE_ADMIN`):

| Payload | Campos |
|---|---|
| `CreateCityPayload` | `code` (2-5 mayúsculas), `name` |
| `UpdateCityPayload` | `name` (el `code` es inmutable) |

### `Event` (`src/models/events.ts`)

El modelo es un **espejo del `EventResponse` del backend**, con un campo de presentación adicional:

| Campo | Tipo | Descripción |
|---|---|---|
| `id` | `number` | Identificador del evento en el backend (se usa como `eventId` al reservar) |
| `code` | `string` | Código legible del evento (p. ej. `evt-1`) |
| `cityId` | `number` | Referencia a la ciudad (`GET /api/v1/cities`) |
| `cityName` | `string` | *Presentación*: nombre de ciudad resuelto por el servicio con el map `cityId → name` |
| `name` | `string` | Nombre del evento (antes `title`) |
| `venue` | `string` | Sede |
| `capacity` / `ticketsSold` | `number` | Disponibilidad = `capacity - ticketsSold` |
| `artist` | `string` | Artista principal |
| `eventDate` | `Date` | Fecha del evento (ISO, parseada en el servicio) |
| `eventTime` | `string` | Hora (`21:00`) |
| `price` | `number` | Precio por entrada en **CLP** |
| `imageUrl?` | `string` | Imagen del artista (`/images/…`) |
| `featured` | `boolean` | Marca el evento destacado (banner) — antes `isFeatured` |
| `status` | `EventStatus` | Estado tipado con `enum` |

> Ciudad no resuelta: si el `cityId` no aparece en el map (o el evento no trae `cityId`), `cityName`
> se muestra como el propio id o `Ciudad por confirmar`.

### `EventStatus`

`SCHEDULED` (próximamente) · `ON_SALE` (a la venta) · `SOLD_OUT` (agotado) · `LIVE` (en
vivo) · `FINISHED` (finalizado) · `CANCELED` (cancelado)

### `Booking` / `CreateBookingRequest` (`src/models/booking.ts`)

- `Booking`: `id`, `eventId`, `customerName`, `customerEmail`, `quantity`, `unitPrice`, `totalPrice`,
  `status` (`BookingStatus`: `PENDING` · `CONFIRMED` · `REJECTED` · `CANCELLED`), `createdAt`.
  `quantity` se parsea del campo `ticketsPurchased` del backend (`OrderResponse`).
- `CreateBookingRequest`: `eventId: number` (el id del backend, **no** el `code`), `customerName`,
  `customerEmail`, `quantity`, `unitPrice`.

## Arquitectura del frontend

- **`config/`** — valores centrales: endpoints (`/api/v1/events`, `/api/v1/cities`,
  `/api/v1/orders`, `/api/v1/auth/login`), moneda (`es-CL`, CLP) y delay de red simulado (`0`).
- **`models/`** — interfaces y enums puros, sin lógica.
- **`services/`** — capa asíncrona: `fetch` + `response.ok` + `try/catch` + parseo con type guards
  (`unknown`, cero `any`).
  - `EventService.getAllEvents()` hace `GET events` + `GET cities` **en paralelo**, construye el map
    de ciudades y deriva `cityName`.
  - `BookingService` traduce los errores de negocio a mensajes amigables (`400`/`404`/`422`/`5xx`).
  - `EventService.createEvent()` / `updateEvent()` envían `POST /api/v1/events` y
    `PUT /api/v1/events/{id}` con cabecera `Authorization: Bearer <token>` (panel admin).
  - `AdminAuthService` gestiona la sesión de administrador: `login(email, password)` hace
    `POST /api/v1/auth/login`, guarda el token JWT en `sessionStorage` y `getAuthHeaders()` lo envía
    como `Bearer`.
- **`views/`** — `EventBoardView` orquesta los estados (loading, render, vacío, error), crea/sincroniza
  la barra de filtros y resuelve los clics por `data-id` (`String(event.id)`). `AdminBoardView` renderiza
  la grilla admin (`EventCard` con `adminMode`) y abre el editor con el evento seleccionado.
- **`components/`** — piezas de UI generadas como templates dinámicos: `EventCard`, `FeaturedBanner`,
  `BookingForm`, `EventToolbar`, `Footer`, `LoadingSkeleton` y `StateViews`. `EventToolbar` guarda el
  filtro actual (WeakMap) para combinar controles sin recrear el DOM y sin perder el foco del buscador.
- **`AdminPanel`** (`src/components/AdminPanel/`) — **gestión completa de eventos y ciudades**:
  - **Eventos:** formulario crear/editar con validación cliente (campos obligatorios, capacidad > 0, precio > 0, fecha, estado, destacado), payload con `cityId` desde selector dinámico, botones de sesión, reintento tras `401`.
  - **Ciudades:** botón **"Nueva ciudad"** junto a "Nuevo evento"; tabla con código, nombre y acciones **editar** (lápiz) / **eliminar** (papelera); formulario crear/editar con validación (código 2-5 mayúsculas, nombre obligatorio); la lista se recarga automáticamente tras cada CRUD y el selector de ciudades en el formulario de eventos se actualiza en tiempo real.
- **`utils/`** — fechas, moneda, iconos, validaciones (email, rango), filtros/orden de eventos
  (funciones puras) y serialización de filtros en la URL.
- **`styles/`** — tema escenario (violeta/fucsia, Space Grotesk) y animación `fade-up`
  (respeta `prefers-reduced-motion`).
- **`main.ts`** — bootstrap: lee los filtros desde la URL, re-renderiza la cartelera al cambiar un
  filtro y actualiza la URL con `history.replaceState`.
- **`main-admin.ts`** — bootstrap de `/admin`: si no hay sesión (`AdminAuthService.isLoggedIn()`),
  pide credenciales con `promptAdminLogin()`; luego `AdminBoardView` renderiza la grilla de eventos
  en modo administración (`EventCard` con `adminMode`) y abre el `AdminPanel` al pulsar "Editar".

## Flujo de datos

1. `main.ts` pide la cartelera a `EventService.getAllEvents()` (eventos + ciudades en paralelo).
2. `EventBoardView` muestra skeletons, la barra de filtros, el banner destacado (`featured`) y la grilla.
3. Los filtros (búsqueda por texto, ciudad, estado) y el ordenamiento (fecha, precio, nombre,
   disponibilidad) se aplican con funciones puras (`src/utils/event.filter.utils.ts`, donde la ciudad
   se compara por `cityName`) y se reflejan en la URL (`?q=...&ciudad=...&estado=...&orden=...`).
4. Al pulsar "Comprar Entradas" se preselecciona el evento en el formulario.
5. `BookingForm` valida en el cliente y envía la reserva con `POST /api/v1/orders`
   (`eventId` numérico + `quantity`).
6. Éxito → pantalla de confirmación con código y total. Error (422 sin stock / 400 / 404 / 500 /
   502 backend caído / red) → mensaje amigable en pantalla.

## Ruta de administración (`/admin`)

- La app es una **MPA con dos entradas**: `index.html` (cartelera pública) y `admin.html` (panel de
  administración), declaradas en `vite.config.ts`. El bundle público **no incluye** el código admin.
- **Autenticación:** el backend protege los endpoints de escritura con **JWT** (rol `ROLE_ADMIN`).
  El frontend pide email y contraseña con un modal (`promptAdminLogin`); `AdminAuthService.login(...)`
  hace `POST /api/v1/auth/login`, guarda el **token JWT** en `sessionStorage` y `getAuthHeaders()`
  envía `Authorization: Bearer <token>` en cada `POST/PUT/DELETE` de eventos y ciudades.
- **Seguridad:** la sesión solo oculta la UI de administración; la seguridad real reside en el JWT del
  backend (los tokens expiran y las mutaciones exigen rol `ROLE_ADMIN`). La sesión se persiste en
  `sessionStorage` bajo la clave `ticketera.admin.token`.
- **Flujo:** si el usuario no está logueado, `main-admin.ts` muestra el modal de login. `AdminBoardView`
  renderiza la grilla con `EventCard` en `adminMode` (botón "Editar") y delega en `AdminPanel` el
  formulario de crear/editar (estado, ciudad, destacado, stock) con validación y manejo de errores de
  negocio (400/401/404/409/422). El selector de **ciudad en el formulario de eventos se actualiza
  dinámicamente** cada vez que se crea, edita o elimina una ciudad desde el mismo panel.

## Estrategia de resiliencia

- **`EventService`**: si el catálogo falla o la respuesta no es un array, se propaga el error y la
  vista muestra el estado de error con botón "Reintentar". Si el endpoint de ciudades falla, los
  eventos igual se renderizan (con `cityName` degradado).
- **`BookingService`**: solo un `TypeError` de `fetch` (servidor apagado) genera una reserva local de
  respaldo; los errores de negocio (`4xx`/`5xx`) se propagan y se traducen a mensajes amigables
  (p. ej. `502` → "El servicio de reservas no está disponible en este momento...").
- Si la respuesta de error **no es JSON** (p. ej. una página HTML de un host estático sin API, como
  Netlify), se interpreta como "servicio de reservas no disponible" y no como un evento inexistente.

## Scripts

| Comando | Descripción |
|---|---|
| `pnpm run dev` | Servidor de desarrollo (Vite, proxy `/api` → `:8081`) |
| `pnpm run build` | `tsc` (verificación estricta) + `vite build` |
| `pnpm run preview` | Previsualizar el build de producción |
| `pnpm run test` | Ejecutar la suite Vitest |
| `pnpm run coverage` | Suite + reporte de cobertura (v8, umbral 100% en `vite.config.ts`) |

## Tests

Suite actual: **21 archivos / 273 tests** en verde.

- `tests/utils/` — fechas (ISO), moneda, validaciones, iconos, HTTP, filtros/orden de eventos y URL
  de filtros
- `tests/config/` — configuración de la app
- `tests/services/` — `EventService` (doble fetch, parseo, map de ciudades, fallos, `createEvent`/
  `updateEvent`, **`getAllCities` / `createCity` / `updateCity` / `deleteCity`**), `BookingService` (confirmación,
  400/404/409/422/502/5xx, mensajes de servidor, respaldo local) y `AdminAuthService`
  (login JWT vía `POST /api/v1/auth/login`, logout, headers `Bearer`, modal de login)
- `tests/components/` — `BookingForm`, `EventCard` (incl. `adminMode`), `FeaturedBanner`, `EventToolbar`,
  `Footer`, `StateViews`, `LoadingSkeleton` y `AdminPanel` (crear/editar eventos **y ciudades**,
  validación, cierre de sesión, reintento 401)
- `tests/views/` — `EventBoardView` (loading, filtros, render, vacío, error, clics y guards nulos) y
  `AdminBoardView` (grid admin, clics, `renderAdminPanel` con callbacks `onCitySaved`/`onCityDeleted`,
  editor)

> **Cobertura 100 %:** la suite alcanza 100 % en líneas, funciones, ramas y sentencias
> (`pnpm run coverage`). El `exclude` ignora los bootstraps `src/main.ts` y `src/main-admin.ts`, los
> barrels `**/index.ts`, `src/models/city.ts` (modelo tipo-solo, sin código en runtime) y archivos de
> config/build. Unas pocas guardias de nulidad son inalcanzables
> por diseño y están documentadas con `/* c8 ignore */` en el código.

## Personalización de datos

- Los eventos y ciudades viven en el **backend** (PostgreSQL). El frontend solo los consume; `cityName`
  se deriva en el cliente desde `GET /api/v1/cities`.
- **Las ciudades también se pueden gestionar desde el panel `/admin`** (crear, editar, eliminar) y el
  selector de ciudades en el formulario de eventos se actualiza en tiempo real.
- Las imágenes de los artistas van en `public/images/`; si una imagen falta, la tarjeta usa
  `placeholder.svg` por medio del `onerror`.
- La moneda, los endpoints y el delay se configuran en `src/config/app.config.ts`.