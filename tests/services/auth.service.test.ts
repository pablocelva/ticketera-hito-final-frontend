import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  AdminAuthService,
  buildBasicAuthHeader,
  createAdminLoginModal,
  promptAdminLogin,
  type AdminLoginCallbacks,
} from '../../src/services/auth.service';

function fillInput(overlay: HTMLElement, id: string, value: string): void {
  const input = overlay.querySelector<HTMLInputElement>(`#${id}`);
  if (input !== null) {
    input.value = value;
  }
}

describe('auth.service', () => {
  beforeEach(() => {
    sessionStorage.clear();
  });

  afterEach(() => {
    sessionStorage.clear();
    document.body.replaceChildren();
  });

  describe('buildBasicAuthHeader', () => {
    it('codifica usuario y contraseña en Base64 con prefijo Basic', () => {
      expect(buildBasicAuthHeader('admin', 'admin')).toBe('Basic YWRtaW46YWRtaW4=');
    });

    it('soporta caracteres no ASCII (UTF-8)', () => {
      expect(buildBasicAuthHeader('ñ', 'pw')).toBe('Basic w7E6cHc=');
    });

    it('maneja credenciales vacías', () => {
      expect(buildBasicAuthHeader('', '')).toBe('Basic Og==');
    });
  });

  describe('AdminAuthService', () => {
    it('empieza sin sesión activa', () => {
      expect(AdminAuthService.isLoggedIn()).toBe(false);
      expect(AdminAuthService.getAuthHeaders()).toEqual({});
    });

    it('mantiene la sesión activa tras login y la limpia con logout', () => {
      AdminAuthService.login('admin', 'admin');
      expect(AdminAuthService.isLoggedIn()).toBe(true);
      expect(AdminAuthService.getAuthHeaders()).toEqual({
        Authorization: 'Basic YWRtaW46YWRtaW4=',
      });
      AdminAuthService.logout();
      expect(AdminAuthService.isLoggedIn()).toBe(false);
      expect(AdminAuthService.getAuthHeaders()).toEqual({});
    });

    it('requiere usuario y contraseña para construir el header', () => {
      sessionStorage.setItem('ticketera.admin.username', 'admin');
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

    it('llama onLogin con usuario recortado y contraseña sin recortar', () => {
      const callbacks = createCallbacks();
      const overlay = createAdminLoginModal(callbacks);
      const form = overlay.querySelector('#form-login-admin') as HTMLFormElement;

      fillInput(overlay, 'admin-usuario', '  admin  ');
      fillInput(overlay, 'admin-password', ' adminpass ');
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      expect(callbacks.onLogin).toHaveBeenCalledTimes(1);
      expect(callbacks.onLogin).toHaveBeenCalledWith('admin', ' adminpass ');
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
    it('resuelve true al confirmar credenciales válidas', async () => {
      const promise = promptAdminLogin();
      const overlay = document.querySelector('[role="dialog"]') as HTMLElement;
      expect(overlay).not.toBeNull();

      fillInput(overlay, 'admin-usuario', 'admin');
      fillInput(overlay, 'admin-password', 'admin');
      const form = overlay.querySelector('#form-login-admin') as HTMLFormElement;
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));

      await expect(promise).resolves.toBe(true);
      expect(AdminAuthService.isLoggedIn()).toBe(true);
      expect(document.querySelector('[role="dialog"]')).toBeNull();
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