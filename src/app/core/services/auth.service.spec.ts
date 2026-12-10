import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { AuthService } from './auth.service';
import { APP_CONFIG } from '../config/app.config';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('starts unauthenticated when sessionStorage is empty', () => {
    expect(service.isAuthenticated()).toBe(false);
    expect(service.isAdmin()).toBe(false);
    expect(service.user()).toBeNull();
  });

  it('logs in, persists session, and updates signals', async () => {
    const loginPromise = firstValueFrom(service.login('admin@ticketera.com', 'secret'));
    const req = httpMock.expectOne(APP_CONFIG.LOGIN_ENDPOINT);
    expect(req.request.method).toBe('POST');
    req.flush({
      token: 'jwt-123',
      id: 1,
      email: 'admin@ticketera.com',
      fullName: 'Admin User',
      role: 'ROLE_ADMIN',
    });

    const user = await loginPromise;
    expect(user.email).toBe('admin@ticketera.com');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(true);
    expect(service.getToken()).toBe('jwt-123');
  });

  it('rejects empty credentials before calling API', async () => {
    await expect(firstValueFrom(service.login(' ', ''))).rejects.toThrow(
      'Email y contraseña son obligatorios',
    );
  });

  it('registers a new user and persists session', async () => {
    const promise = firstValueFrom(service.register('user@test.com', 'pass123', 'Test User'));
    const req = httpMock.expectOne('/api/v1/auth/register');
    expect(req.request.method).toBe('POST');
    req.flush({
      token: 'jwt-user',
      id: 2,
      email: 'user@test.com',
      fullName: 'Test User',
      role: 'ROLE_USER',
    });

    const user = await promise;
    expect(user.fullName).toBe('Test User');
    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(false);
  });

  it('clears session on logout', async () => {
    const loginPromise = firstValueFrom(service.login('user@test.com', 'secret'));
    httpMock.expectOne(APP_CONFIG.LOGIN_ENDPOINT).flush({ token: 'jwt-abc', role: 'ROLE_USER' });
    await loginPromise;

    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
    expect(service.user()).toBeNull();
  });
});
