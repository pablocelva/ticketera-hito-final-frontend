import { renderIcon } from '../utils/icon.utils';
import { Lock, X } from 'lucide';
import { APP_CONFIG } from '../config/app.config';

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: string;
  createdAt?: string;
}

export type AuthListener = (user: User | null) => void;

const TOKEN_KEY_ADMIN = 'ticketera.admin.token';
export const TOKEN_KEY_USER = 'ticketera.user.token';
const TOKEN_KEY_UNIFIED = 'ticketera_jwt_token';
const USER_KEY_UNIFIED = 'ticketera_user_info';

export class AuthService {
  private static listeners: Set<AuthListener> = new Set();

  private static getStorage(): Storage {
    try {
      if (typeof window !== 'undefined' && window.sessionStorage) {
        return window.sessionStorage;
      }
    } catch {
      // fallback
    }
    return sessionStorage;
  }

  static getToken(): string | null {
    const storage = this.getStorage();
    return (
      storage.getItem(TOKEN_KEY_UNIFIED) ||
      storage.getItem(TOKEN_KEY_USER) ||
      storage.getItem(TOKEN_KEY_ADMIN)
    );
  }

  static getCurrentUser(): User | null {
    const storage = this.getStorage();
    const raw = storage.getItem(USER_KEY_UNIFIED) || storage.getItem('neonpulse_user_info');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  static isAuthenticated(): boolean {
    return Boolean(this.getToken());
  }

  static isAdmin(): boolean {
    const user = this.getCurrentUser();
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    return (
      role === 'ROLE_ADMIN' ||
      role === 'ADMIN' ||
      user.email === 'admin@ticketera.com' ||
      user.email === 'admin@mail.com'
    );
  }

  static onAuthStateChange(listener: AuthListener): () => void {
    this.listeners.add(listener);
    try {
      listener(this.getCurrentUser());
    } catch (err) {
      console.error('[AuthService] Error en auth listener inicial:', err);
    }
    return () => {
      this.listeners.delete(listener);
    };
  }

  private static notifyListeners(user: User | null): void {
    this.listeners.forEach((listener) => {
      try {
        listener(user);
      } catch (err) {
        console.error('[AuthService] Error en auth listener:', err);
      }
    });
  }

  static async login(email: string, password: string): Promise<User> {
    const cleanEmail = email.trim();
    if (cleanEmail === '' || password === '') {
      throw new Error('Email y contraseña son obligatorios');
    }

    const response = await fetch(APP_CONFIG.LOGIN_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password }),
    });

    if (!response.ok) {
      throw new Error('Credenciales inválidas');
    }

    const data: unknown = await response.json();
    if (typeof data !== 'object' || data === null) {
      throw new Error('Respuesta inválida del servidor');
    }

    const token = (data as Record<string, unknown>).token;
    if (typeof token !== 'string' || token.trim() === '') {
      throw new Error('No se recibió token de autenticación');
    }

    const user: User = {
      id: Number((data as Record<string, unknown>).id || 0),
      email: String((data as Record<string, unknown>).email || cleanEmail),
      fullName: String((data as Record<string, unknown>).fullName || cleanEmail.split('@')[0]),
      role: String((data as Record<string, unknown>).role || 'ROLE_USER'),
    };

    const storage = this.getStorage();
    storage.setItem(TOKEN_KEY_UNIFIED, token);
    storage.setItem(TOKEN_KEY_USER, token);
    if (user.role.includes('ADMIN') || user.email.includes('admin')) {
      storage.setItem(TOKEN_KEY_ADMIN, token);
    }
    storage.setItem(USER_KEY_UNIFIED, JSON.stringify(user));
    storage.setItem('neonpulse_user_info', JSON.stringify(user));

    this.notifyListeners(user);
    return user;
  }

  static async register(email: string, password: string, fullName: string): Promise<User> {
    const cleanEmail = email.trim();
    const cleanName = fullName.trim();
    if (cleanEmail === '' || password === '' || cleanName === '') {
      throw new Error('Todos los campos son obligatorios');
    }

    const endpoint = APP_CONFIG.LOGIN_ENDPOINT.replace('/login', '/register');
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password, fullName: cleanName }),
    });

    if (!response.ok) {
      throw new Error('Error al registrar usuario');
    }

    const data: unknown = await response.json();
    if (typeof data !== 'object' || data === null) {
      throw new Error('Respuesta inválida del servidor');
    }

    const token = (data as Record<string, unknown>).token;
    if (typeof token !== 'string' || token.trim() === '') {
      throw new Error('No se recibió token de autenticación');
    }

    const user: User = {
      id: Number((data as Record<string, unknown>).id || 0),
      email: String((data as Record<string, unknown>).email || cleanEmail),
      fullName: String((data as Record<string, unknown>).fullName || cleanName),
      role: String((data as Record<string, unknown>).role || 'ROLE_USER'),
    };

    const storage = this.getStorage();
    storage.setItem(TOKEN_KEY_UNIFIED, token);
    storage.setItem(TOKEN_KEY_USER, token);
    storage.setItem(USER_KEY_UNIFIED, JSON.stringify(user));
    storage.setItem('neonpulse_user_info', JSON.stringify(user));

    this.notifyListeners(user);
    return user;
  }

  static logout(): void {
    const storage = this.getStorage();
    storage.removeItem(TOKEN_KEY_UNIFIED);
    storage.removeItem(TOKEN_KEY_USER);
    storage.removeItem(TOKEN_KEY_ADMIN);
    storage.removeItem(USER_KEY_UNIFIED);
    storage.removeItem('neonpulse_user_info');
    this.notifyListeners(null);
  }

  static getAuthHeaders(): Record<string, string> {
    const token = this.getToken();
    if (!token) return {};
    return { Authorization: `Bearer ${token}` };
  }

  static async fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
    const headers = new Headers(options.headers || {});
    const authHeaders = this.getAuthHeaders();
    Object.entries(authHeaders).forEach(([k, v]) => headers.set(k, v));
    return fetch(url, { ...options, headers });
  }
}

// ----------------------------------------------------------------------
// Clases y métodos de compatibilidad con versiones previas y tests
// ----------------------------------------------------------------------

export class AdminAuthService {
  static isLoggedIn(): boolean {
    return sessionStorage.getItem(TOKEN_KEY_ADMIN) !== null;
  }

  static async login(email: string, password: string): Promise<boolean> {
    if (email.trim() === '' || password === '') {
      return false;
    }
    try {
      const response = await fetch(APP_CONFIG.LOGIN_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (!response.ok) {
        return false;
      }
      const data: unknown = await response.json();
      if (typeof data !== 'object' || data === null) {
        return false;
      }
      const token = (data as Record<string, unknown>).token;
      if (typeof token !== 'string' || token.trim() === '') {
        return false;
      }
      sessionStorage.setItem(TOKEN_KEY_ADMIN, token);
      const user: User = {
        id: Number((data as Record<string, unknown>).id || 1),
        email: String((data as Record<string, unknown>).email || email.trim()),
        fullName: String((data as Record<string, unknown>).fullName || 'Administrador'),
        role: String((data as Record<string, unknown>).role || 'ROLE_ADMIN'),
      };
      sessionStorage.setItem(USER_KEY_UNIFIED, JSON.stringify(user));
      sessionStorage.setItem('neonpulse_user_info', JSON.stringify(user));
      return true;
    } catch {
      return false;
    }
  }

  static logout(): void {
    sessionStorage.removeItem(TOKEN_KEY_ADMIN);
  }

  static getToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY_ADMIN);
  }

  static getAuthHeaders(): Record<string, string> {
    const token = sessionStorage.getItem(TOKEN_KEY_ADMIN);
    if (token === null) {
      return {};
    }
    return { Authorization: `Bearer ${token}` };
  }
}

export class UserAuthService {
  private static _listeners: ((user: User | null) => void)[] = [];

  static isLoggedIn(): boolean {
    return AuthService.isAuthenticated();
  }

  static async login(email: string, password: string): Promise<boolean> {
    try {
      await AuthService.login(email, password);
      return true;
    } catch {
      return false;
    }
  }

  static async register(email: string, password: string, fullName: string): Promise<boolean> {
    try {
      await AuthService.register(email, password, fullName);
      return true;
    } catch {
      return false;
    }
  }

  static logout(): void {
    AuthService.logout();
    UserAuthService._listeners.forEach((l) => l(null));
  }

  static getToken(): string | null {
    return AuthService.getToken();
  }

  static getAuthHeaders(): Record<string, string> {
    return AuthService.getAuthHeaders();
  }

  static onAuthStateChange(listener: (user: User | null) => void): () => void {
    return AuthService.onAuthStateChange(listener);
  }

  static getCurrentUser(): User | null {
    return AuthService.getCurrentUser();
  }
}

export interface AdminLoginCallbacks {
  onLogin: (email: string, password: string) => Promise<boolean>;
  onCancel: () => void;
}

function buildAdminLoginHtml(): string {
  return `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="titulo-login-admin"
    >
      <div class="w-full max-w-sm bg-zinc-950 border border-violet-800/80 rounded-xl p-6 shadow-2xl relative overflow-hidden">
        <div class="absolute top-0 right-0 w-28 h-28 bg-violet-600/10 rounded-full blur-2xl pointer-events-none"></div>
        <div class="flex items-center justify-between mb-4">
          <div class="flex items-center gap-2">
            ${renderIcon(Lock, 'w-5 h-5 text-violet-500')}
            <h2 id="titulo-login-admin" class="text-base font-black uppercase tracking-tight text-white">Acceso administrador</h2>
          </div>
          <button
            type="button"
            id="btn-cancelar-login"
            class="text-zinc-400 hover:text-white transition-colors cursor-pointer"
            aria-label="Cancelar acceso"
          >
            ${renderIcon(X, 'w-5 h-5')}
          </button>
        </div>

        <form id="form-login-admin" class="space-y-3" novalidate>
          <div class="space-y-1.5">
            <label for="admin-usuario" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Email</label>
            <input
              type="email"
              id="admin-usuario"
              name="email"
              autocomplete="username"
              class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150"
              placeholder="admin@ticketera.com"
              required
            />
          </div>
          <div class="space-y-1.5">
            <label for="admin-password" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Contraseña</label>
            <input
              type="password"
              id="admin-password"
              name="password"
              autocomplete="current-password"
              class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150"
              placeholder="••••••••"
              required
            />
          </div>

          <div id="bloque-login-error" class="hidden text-xs font-bold text-red-400 bg-red-950/70 border border-red-800/80 rounded-lg p-3">
            Email y contraseña son obligatorios.
          </div>

          <button
            type="submit"
            id="btn-acceder"
            class="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider border border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all duration-150 cursor-pointer"
          >
            ${renderIcon(Lock, 'w-4 h-4')}
            <span>Acceder</span>
          </button>
        </form>
      </div>
    </div>
  `;
}

export function createAdminLoginModal(callbacks: AdminLoginCallbacks): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = buildAdminLoginHtml().trim();
  const overlay = container.firstElementChild as HTMLElement | null;
  if (!overlay) {
    throw new Error('No se pudo crear el modal de acceso administrador.');
  }

  const form = overlay.querySelector('#form-login-admin') as HTMLFormElement | null;
  const usuario = overlay.querySelector('#admin-usuario') as HTMLInputElement | null;
  const password = overlay.querySelector('#admin-password') as HTMLInputElement | null;
  const errorBlock = overlay.querySelector('#bloque-login-error') as HTMLElement | null;
  const cancelButton = overlay.querySelector('#btn-cancelar-login') as HTMLButtonElement | null;
  const submitButton = overlay.querySelector('#btn-acceder') as HTMLButtonElement | null;

  if (form !== null && usuario !== null && password !== null && errorBlock !== null && cancelButton !== null) {
    form.addEventListener('submit', (submitEvent) => {
      submitEvent.preventDefault();
      const email = usuario.value.trim();
      const passwordValue = password.value;
      if (email === '' || passwordValue === '') {
        errorBlock.textContent = 'Email y contraseña son obligatorios.';
        errorBlock.classList.remove('hidden');
        return;
      }
      void Promise.resolve(callbacks.onLogin(email, passwordValue)).then((ok) => {
        if (!ok && errorBlock !== null) {
          errorBlock.textContent = 'Las credenciales no son válidas. Inténtalo de nuevo.';
          errorBlock.classList.remove('hidden');
        }
        if (submitButton !== null) {
          submitButton.disabled = false;
        }
      });
      if (submitButton !== null) {
        submitButton.disabled = true;
      }
    });
    cancelButton.addEventListener('click', () => callbacks.onCancel());
  }

  return overlay;
}

export function promptAdminLogin(): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    const overlay = createAdminLoginModal({
      onLogin: async (email, password): Promise<boolean> => {
        const ok = await AdminAuthService.login(email, password);
        if (ok) {
          overlay.remove();
          resolve(true);
        }
        return ok;
      },
      onCancel: () => {
        overlay.remove();
        resolve(false);
      },
    });
    document.body.appendChild(overlay);
    const focusTarget = overlay.querySelector('#admin-usuario') as HTMLInputElement | null;
    focusTarget?.focus();
  });
}