# AGENTS.md — Ticketera Frontend (Angular 21 LTS)

Guía de convenciones, arquitectura y mejores prácticas que debe seguir cualquier agente o desarrollador al modificar este repositorio.

## 1. Stack y Estándares de Angular 21 LTS
- **Standalone + Zoneless:** nunca usar `NgModules` ni reintroducir `zone.js`.
- **Change Detection:** todos los componentes deben usar `ChangeDetectionStrategy.OnPush`.
- **Reactividad:** preferir **Signals** (`signal`, `computed`, `effect`, `input()`, `output()`, `viewChild()`) sobre propiedades mutables y `BehaviorSubject`.
- **Inyección de dependencias:** usar siempre `inject()` en lugar de inyección por constructor.
- **Templates:** usar control flow nativo (`@if`, `@for (...; track ...)`, `@switch`) y pipes (`clpPrice`, `eventDate`).
- **Formularios:** usar siempre **Reactive Forms** (`FormBuilder.nonNullable`, `Validators`).
- **Ambientes:** configurar variables por ambiente en `src/environments/environment.ts` y `environment.development.ts` (consumidas desde `core/config/app.config.ts`).

## 2. Arquitectura de Carpetas
- `src/app/core/`: servicios singleton (`providedIn: 'root'`), `guards/`, `interceptors/`, `models/` y `config/`.
- `src/app/shared/`: componentes presentacionales reutilizables, `pipes/` y `utils/` puros sin acoplamiento a features.
- `src/app/features/`: vistas cargadas con *lazy loading* (`loadComponent` en `app.routes.ts`) y `title` dinámico por ruta.

## 3. Seguridad y Autenticación (Opción A)
- **Prohibido guardar tokens JWT o datos de sesión en `localStorage` o `sessionStorage`.**
- El Access Token (15 min) y el usuario/rol viven **exclusivamente en memoria** (Signals en `AuthService`).
- La persistencia de sesión entre recargas usa la cookie `HttpOnly` del backend mediante `provideAppInitializer(() => inject(AuthService).restoreSession())` y `withCredentials: true`.
- `authInterceptor` debe renovar silenciosamente ante `401` (en rutas `/api/**` no-auth) y reintentar la petición una vez.
- El rol en frontend (`isAdmin`) es solo un *UI hint*; la autorización real la impone el backend.

## 4. Pagos, UX, Accesibilidad (a11y) y Rendimiento
- Toda compra pública pasa por `CartService` → `CartDrawerComponent` → `/checkout` → **Webpay Plus** → `/payment/return` (no exponer emisión directa sin pago).
- Modales y drawers deben tener `role="dialog"`, `aria-modal="true"` y cierre con `Escape`.
- Regiones dinámicas (errores, toasts, contadores) deben usar `role="alert"` o `aria-live="polite"`.
- Imágenes hero con `fetchpriority="high"`; imágenes de cards con `loading="lazy"`.

## 5. Testing, Build y Documentación
- **Package manager:** usar siempre `pnpm` (`pnpm test`, `pnpm run coverage`, `pnpm build`).
- **Cobertura:** mantener cobertura global **>= 85%** con Vitest + `@vitest/coverage-v8`; toda feature nueva debe incluir su `.spec.ts` co-ubicado.
- **Documentación:** mantener `README.md` conciso (**< 300 líneas**) con shields actualizados y enlazar los detalles técnicos a `docs/` (`architecture.md`, `testing.md`, `auth-and-security.md`, `webpay.md`, `migration-v1-to-v2.md`).
- **Git:** usar Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`). Conservar intacta la rama `v1-vanilla-ts` y el tag `v1.0.0-vanilla-ts`.
