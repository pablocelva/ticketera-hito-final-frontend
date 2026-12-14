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
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('starts unauthenticated in memory', () => {
    expect(service.isAuthenticated()).toBe(false);
    expect(service.isAdmin()).toBe(false);
    expect(service.user()).toBeNull();
  });

  it('logs in with credentials and stores token only in memory', async () => {
    const loginPromise = firstValueFrom(service.login('admin@ticketera.com', 'secret'));
    const req = httpMock.expectOne(APP_CONFIG.LOGIN_ENDPOINT);
    expect(req.request.method).toBe('POST');
    expect(req.request.withCredentials).toBe(true);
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

  it('registers, logs in with Google, refreshes session, and logs out', async () => {
    const regP = firstValueFrom(service.register('user@test.com', 'pass123', 'Test User'));
    httpMock.expectOne('/api/v1/auth/register').flush({
      token: 'jwt-user',
      id: 2,
      email: 'user@test.com',
      fullName: 'Test User',
      role: 'ROLE_USER',
    });
    expect((await regP).fullName).toBe('Test User');

    const googleP = firstValueFrom(service.loginWithGoogle('google-id-token'));
    httpMock.expectOne('/api/v1/auth/google').flush({
      token: 'jwt-google',
      id: 3,
      email: 'g@gmail.com',
      fullName: 'Google User',
      role: 'ROLE_USER',
    });
    expect((await googleP).email).toBe('g@gmail.com');

    const refreshP = firstValueFrom(service.refreshSession());
    const refreshReq = httpMock.expectOne('/api/v1/auth/refresh');
    expect(refreshReq.request.withCredentials).toBe(true);
    refreshReq.flush({
      token: 'jwt-refreshed',
      id: 3,
      email: 'g@gmail.com',
      fullName: 'Google User',
      role: 'ROLE_USER',
    });
    await refreshP;
    expect(service.getToken()).toBe('jwt-refreshed');

    service.logout();
    const logoutReq = httpMock.expectOne('/api/v1/auth/logout');
    expect(logoutReq.request.withCredentials).toBe(true);
    logoutReq.flush(null);
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getToken()).toBeNull();
  });
});
