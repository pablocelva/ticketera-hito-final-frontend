# Autenticación, Seguridad y OAuth2/OIDC (Frontend Angular)

[← Volver al README](../README.md)

## 1. Arquitectura Elegida: Opción A (Zero Web Storage + Silent Refresh)

- **Sin `localStorage` ni `sessionStorage`:** tanto el Access Token (15 min) como el perfil/rol del usuario viven **solo en memoria** dentro de Signals privados en `AuthService`. Esto protege contra robo de sesiones por XSS.
- **Restauración automática al recargar (F5):** `app.config.ts` registra `provideAppInitializer(() => inject(AuthService).restoreSession())`, que invoca `POST /api/v1/auth/refresh` con `withCredentials: true` usando la cookie `HttpOnly` gestionada por el navegador.
- **Renovación silenciosa en `authInterceptor`:** si una petición protegida recibe `401`, el interceptor solicita un nuevo Access Token vía `/api/v1/auth/refresh` y reintenta la petición original de forma transparente.
- **Autorización real en el servidor:** el rol (`isAdmin` Signal) se usa únicamente como *UI hint* (visibilidad de botones y `adminGuard`); el backend siempre valida el JWT en cada operación.

---

## 2. Soporte Google Sign-In (OAuth2 / OIDC)

- `AuthModalComponent` incluye el botón **Continuar con Google** (Google Identity Services cargado en `src/index.html`).
- `AuthService.loginWithGoogle(idToken)` envía el `id_token` de Google a `POST /api/v1/auth/google` con `withCredentials: true`.
- El backend verifica el token con Google y devuelve el **mismo esquema de sesión** (Access Token en memoria + Refresh Token en cookie `HttpOnly`), unificando 100% el flujo de autenticación.

### Cómo habilitarlo en local
1. En **Google Cloud Console** → *APIs & Services → Credentials*, crea un **OAuth 2.0 Client ID** (tipo *Web application*).
2. En **Authorized JavaScript origins**, agrega `http://localhost:4200` (y tu dominio de producción cuando despliegues).
3. Copia el Client ID en `GOOGLE_CLIENT_ID` dentro de `src/app/core/config/app.config.ts` y en `GOOGLE_CLIENT_ID=...` dentro del `.env` del backend.

---

## 3. Consideración a Futuro para Producción: Opción B (BFF / Cookie-Only + CSRF)

Cuando frontend y backend compartan dominio raíz en producción (ej. `app.ticketera.cl` + `api.ticketera.cl`), se puede migrar a **Opción B**:
- Eliminar el header `Authorization: Bearer` y enviar todas las peticiones con `withCredentials: true` + `withXsrfConfiguration()` en `provideHttpClient()`.
- Ventaja: ningún token toca la memoria de JavaScript; trade-off: requiere mismo dominio raíz y manejo de cookies CSRF.
