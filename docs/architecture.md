# Arquitectura — Ticketera Frontend (Angular 21 LTS)

## 1. Principios de Diseño
- **Standalone + Zoneless:** Sin `NgModules` ni `zone.js`. Toda la reactividad se apoya en **Signals** (`signal`, `computed`, `effect`) y `ChangeDetectionStrategy.OnPush`.
- **Separación por responsabilidades:**
  - `core/`: estado global de autenticación, acceso a APIs REST, interceptores y guards.
  - `shared/`: componentes presentacionales, pipes y utilidades puras reutilizables.
  - `features/`: módulos funcionales independientes cargados con *lazy loading*.

## 2. Routing y Seguridad
| Ruta | Componente | Guard | Carga |
| :--- | :--- | :--- | :--- |
| `/` | `EventBoardComponent` | Pública | Lazy |
| `/profile` | `UserProfileComponent` | `authGuard` | Lazy |
| `/admin` | `AdminBoardComponent` | `adminGuard` | Lazy |

- **`authInterceptor`:** Adjunta automáticamente `Authorization: Bearer <token>` a todas las peticiones `/api/**` (excepto `/api/v1/auth/**`).
- **Proxy de desarrollo:** `proxy.conf.json` redirige `/api` hacia `http://localhost:8081` para evitar problemas de CORS en local.

## 3. Gestión de Estado
- **`AuthService`** expone `user`, `token`, `isAuthenticated` y `isAdmin` como Signals de solo lectura, sincronizados con `sessionStorage`.
- **`EventBoardComponent`** mantiene `events`, `filter`, `loading` y `error` como Signals locales y deriva `filteredEvents`, `featuredEvent`, `availableCities` y `availableStatuses` mediante `computed()`. Los filtros se reflejan en los *query params* de la URL (`?q=...&city=...&status=...&sort=...`).
