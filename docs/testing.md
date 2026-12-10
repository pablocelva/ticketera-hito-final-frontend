# Estrategia de Testing — Ticketera Frontend

## 1. Stack de Pruebas
- **Runner:** Vitest 4 integrado con `@angular/build:unit-test`.
- **DOM:** `jsdom`.
- **HTTP Mocking:** `provideHttpClientTesting()` + `HttpTestingController`.
- **Cobertura:** `@vitest/coverage-v8`.

## 2. Pirámide de Tests
1. **Unitarios (`shared/utils`, `shared/pipes`, `core/config`):** validan lógica pura de negocio (formateo CLP, fechas, filtros, ordenamiento y validadores).
2. **Servicios, Guards e Interceptors (`core/`):** verifican contratos REST, mapeo de errores HTTP (400, 401, 404, 409, 422, 5xx), inyección de headers JWT y redirecciones por rol.
3. **Integración de componentes (`features/`, `app.spec.ts`):** validan renderizado, estados de carga/error, Reactive Forms y flujos de reserva/administración.
4. **E2E (Roadmap):** el proyecto queda preparado para incorporar **Playwright** contra el backend Spring Boot en `http://localhost:8081` para cubrir los flujos críticos (login, compra de entrada y CRUD admin).

## 3. Comandos
```bash
pnpm test              # Ejecución única (CI)
pnpm run test:watch    # Modo interactivo en desarrollo
pnpm run coverage      # Ejecución con reporte de cobertura v8
```
