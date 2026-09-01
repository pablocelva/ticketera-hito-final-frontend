import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  AdminAuthService,
  createAdminLoginModal,
  promptAdminLogin,
  type AdminLoginCallbacks,
} from '../../src/services/auth.service';
import { APP_CONFIG } from '../../src/config/app.config';

const TOKEN_KEY = 'ticketera.admin.token';

function fillInput(overlay: HTMLElement, id: string, value: string): void {
  const input = overlay.querySelector<HTMLInputElement>(`#${id}`);
  if (input !== null) {
    input.value = value;
  }
}

function stubLoginOk(token = 'jwt-token-123'): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ token, id: 1, email: 'admin@ticketera.com', role: 'ROLE_ADMIN' }),
    }),
  );
}

function stubLoginFail(): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: false, status: 401, text: async () => '' }),
  );
}

describe('auth.service', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  describe('AdminAuthService', () => {
    it('empieza sin sesión activa', () => {
      expect(AdminAuthService.isLoggedIn()).toBe(false);
      expect(AdminAuthService.getAuthHeaders()).toEqual({});
      expect(AdminAuthService.getToken()).toBeNull();
    });

    it('inicia sesión llamando al servidor y guarda el token JWT', async () => {
      stubLoginOk();
      const ok = await AdminAuthService.login('admin@ticketera.com', 'admin123!');
      expect(ok).toBe(true);
      expect(fetch).toHaveBeenCalledWith(
        APP_CONFIG.LOGIN_ENDPOINT,
        expect.objectContaining({
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'admin@ticketera.com', password: 'admin123!' }),
        }),
      );
      expect(AdminAuthService.isLoggedIn()).toBe(true);
      expect(AdminAuthService.getToken()).toBe('jwt-token-123');
      expect(AdminAuthService.getAuthHeaders()).toEqual({
        Authorization: 'Bearer jwt-token-123',
      });
    });

    it('recorta el email antes de enviarlo', async () => {
      stubLoginOk();
      await AdminAuthService.login('  admin@ticketera.com  ', 'admin123!');
      expect(fetch).toHaveBeenCalledWith(
        APP_CONFIG.LOGIN_ENDPOINT,
        expect.objectContaining({
          body: JSON.stringify({ email: 'admin@ticketera.com', password: 'admin123!' }),
        }),
      );
    });

    it('rechaza credenciales vacías sin llamar al servidor', async () => {
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const ok = await AdminAuthService.login('   ', '');
      expect(ok).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(AdminAuthService.isLoggedIn()).toBe(false);
    });

    it('devuelve false si el servidor rechaza las credenciales', async () => {
      stubLoginFail();
      const ok = await AdminAuthService.login('admin@ticketera.com', 'mala');
      expect(ok).toBe(false);
      expect(AdminAuthService.isLoggedIn()).toBe(false);
    });

    it('devuelve false si la respuesta no trae token', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => ({ id: 1, email: 'admin@ticketera.com' }),
        }),
      );
      const ok = await AdminAuthService.login('admin@ticketera.com', 'admin123!');
      expect(ok).toBe(false);
      expect(AdminAuthService.isLoggedIn()).toBe(false);
    });

    it('devuelve false si la respuesta no es un objeto JSON', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => null,
        }),
      );
      const ok = await AdminAuthService.login('admin@ticketera.com', 'admin123!');
      expect(ok).toBe(false);
      expect(AdminAuthService.isLoggedIn()).toBe(false);
    });

    it('devuelve false si la respuesta no es JSON', async () => {
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          status: 200,
          json: async () => {
            throw new Error('net');
          },
        }),
      );
      const ok = await AdminAuthService.login('admin@ticketera.com', 'admin123!');
      expect(ok).toBe(false);
      expect(AdminAuthService.isLoggedIn()).toBe(false);
    });

    it('devuelve false si el fetch lanza un error de red', async () => {
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('net')));
      const ok = await AdminAuthService.login('admin@ticketera.com', 'admin123!');
      expect(ok).toBe(false);
      expect(AdminAuthService.isLoggedIn()).toBe(false);
    });

    it('mantiene la sesión activa y limpia con logout', async () => {
      stubLoginOk('token-x');
      await AdminAuthService.login('admin@ticketera.com', 'admin123!');
      expect(AdminAuthService.isLoggedIn()).toBe(true);
      AdminAuthService.logout();
      expect(AdminAuthService.isLoggedIn()).toBe(false);
      expect(AdminAuthService.getToken()).toBeNull();
      expect(AdminAuthService.getAuthHeaders()).toEqual({});
    });

    it('requiere un token almacenado para construir el header', () => {
      sessionStorage.setItem(TOKEN_KEY, 'token');
      expect(AdminAuthService.getAuthHeaders()).toEqual({
        Authorization: 'Bearer token',
      });
      sessionStorage.clear();
      expect(AdminAuthService.getAuthHeaders()).toEqual({});
    });
  });

  describe('createAdminLoginModal', () => {
    const createCallbacks = (): AdminLoginCallbacks => ({
      onLogin: vi.fn(),
      onCancel: vi.fn(),
    });

    it('construye el overlay con formulario y acciones', () => {
      const overlay = createAdminLoginModal(createCallbacks());
      expect(overlay).toBeInstanceOf(HTMLElement);
      expect(overlay.getAttribute('role')).toBe('dialog');
      expect(overlay.querySelector('#form-login-admin')).not.toBeNull();
      expect(overlay.querySelector('#btn-acceder')).not.toBeNull();
      expect(overlay.querySelector('#btn-cancelar-login')).not.toBeNull();
    });

    it('muestra un error si las credenciales están vacías', () => {
      const overlay = createAdminLoginModal(createCallbacks());
      const errorBlock = overlay.querySelector('#bloque-login-error') as HTMLElement;
      const form = overlay.querySelector('#form-login-admin') as HTMLFormElement;

      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      expect(errorBlock.classList.contains('hidden')).toBe(false);
      expect(errorBlock.textContent).toContain('obligatorios');
    });

    it('llama onLogin con email recortado y contraseña sin recortar', () => {
      const callbacks = createCallbacks();
      const overlay = createAdminLoginModal(callbacks);
      const form = overlay.querySelector('#form-login-admin') as HTMLFormElement;

      fillInput(overlay, 'admin-usuario', '  admin@ticketera.com  ');
      fillInput(overlay, 'admin-password', ' adminpass ');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      expect(callbacks.onLogin).toHaveBeenCalledTimes(1);
      expect(callbacks.onLogin).toHaveBeenCalledWith('admin@ticketera.com', ' adminpass ');
    });

    it('deshabilita el botón de acceso mientras se procesa el login', () => {
      const callbacks = createCallbacks();
      const overlay = createAdminLoginModal({
        onLogin: () => new Promise<void>(() => undefined),
        onCancel: callbacks.onCancel,
      });
      const form = overlay.querySelector('#form-login-admin') as HTMLFormElement;
      const submitButton = overlay.querySelector('#btn-acceder') as HTMLButtonElement;

      fillInput(overlay, 'admin-usuario', 'admin@ticketera.com');
      fillInput(overlay, 'admin-password', 'admin123!');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      expect(submitButton.disabled).toBe(true);
    });

    it('muestra el error de credenciales si onLogin devuelve false', async () => {
      const overlay = createAdminLoginModal({
        onLogin: () => Promise.resolve(false),
        onCancel: vi.fn(),
      });
      const errorBlock = overlay.querySelector('#bloque-login-error') as HTMLElement;
      const submitButton = overlay.querySelector('#btn-acceder') as HTMLButtonElement;
      const form = overlay.querySelector('#form-login-admin') as HTMLFormElement;

      fillInput(overlay, 'admin-usuario', 'admin@ticketera.com');
      fillInput(overlay, 'admin-password', 'admin123!');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => {
        expect(submitButton.disabled).toBe(false);
      });
      expect(errorBlock.classList.contains('hidden')).toBe(false);
      expect(errorBlock.textContent).toContain('no son válidas');
    });

    it('no muestra error si onLogin devuelve undefined (éxito)', async () => {
      const overlay = createAdminLoginModal({
        onLogin: () => Promise.resolve(undefined),
        onCancel: vi.fn(),
      });
      const errorBlock = overlay.querySelector('#bloque-login-error') as HTMLElement;
      const form = overlay.querySelector('#form-login-admin') as HTMLFormElement;

      fillInput(overlay, 'admin-usuario', 'admin@ticketera.com');
      fillInput(overlay, 'admin-password', 'admin123!');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => {
        expect(errorBlock.classList.contains('hidden')).toBe(true);
      });
    });

    it('llama onCancel al pulsar cancelar', () => {
      const callbacks = createCallbacks();
      const overlay = createAdminLoginModal(callbacks);
      const cancel = overlay.querySelector('#btn-cancelar-login') as HTMLButtonElement;

      cancel.click();

      expect(callbacks.onCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('promptAdminLogin', () => {
    it('resuelve true y cierra el modal tras un login exitoso', async () => {
      stubLoginOk('token-abc');
      const promise = promptAdminLogin();
      const overlay = document.querySelector('[role="dialog"]') as HTMLElement;
      expect(overlay).not.toBeNull();

      fillInput(overlay, 'admin-usuario', 'admin@ticketera.com');
      fillInput(overlay, 'admin-password', 'admin123!');
      const form = overlay.querySelector('#form-login-admin') as HTMLFormElement;
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await expect(promise).resolves.toBe(true);
      expect(AdminAuthService.isLoggedIn()).toBe(true);
      expect(document.querySelector('[role="dialog"]')).toBeNull();
    });

    it('mantiene el modal abierto si el login falla', async () => {
      stubLoginFail();
      const promise = promptAdminLogin();
      const overlay = document.querySelector('[role="dialog"]') as HTMLElement;

      fillInput(overlay, 'admin-usuario', 'admin@ticketera.com');
      fillInput(overlay, 'admin-password', 'mala');
      const form = overlay.querySelector('#form-login-admin') as HTMLFormElement;
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await vi.waitFor(() => {
        expect(
          (overlay.querySelector('#bloque-login-error') as HTMLElement).classList.contains('hidden'),
        ).toBe(false);
      });
      expect(AdminAuthService.isLoggedIn()).toBe(false);
      expect(document.querySelector('[role="dialog"]')).not.toBeNull();

      const cancel = overlay.querySelector('#btn-cancelar-login') as HTMLButtonElement;
      cancel.click();

      await expect(promise).resolves.toBe(false);
    });

    it('resuelve false y no inicia sesión al cancelar', async () => {
      const promise = promptAdminLogin();
      const overlay = document.querySelector('[role="dialog"]') as HTMLElement;
      const cancel = overlay.querySelector('#btn-cancelar-login') as HTMLButtonElement;

      cancel.click();

      await expect(promise).resolves.toBe(false);
      expect(AdminAuthService.isLoggedIn()).toBe(false);
    });
  });
});
