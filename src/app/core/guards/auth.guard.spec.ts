import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { adminGuard, authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';
import { APP_CONFIG } from '../config/app.config';

describe('authGuard & adminGuard', () => {
  let authService: AuthService;
  let httpMock: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('redirects unauthenticated users to /', () => {
    const resAuth = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));
    const resAdmin = TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never));
    expect(resAuth).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resAuth as UrlTree)).toBe('/');
    expect(resAdmin).toBeInstanceOf(UrlTree);
  });

  it('allows authenticated regular user in authGuard but blocks adminGuard', async () => {
    const p = firstValueFrom(authService.login('user@test.com', '1234'));
    httpMock.expectOne(APP_CONFIG.LOGIN_ENDPOINT).flush({ token: 't1', role: 'ROLE_USER' });
    await p;

    expect(TestBed.runInInjectionContext(() => authGuard({} as never, {} as never))).toBe(true);
    expect(
      TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never)),
    ).toBeInstanceOf(UrlTree);
  });

  it('allows admin user in adminGuard', async () => {
    const p = firstValueFrom(authService.login('admin@ticketera.com', '1234'));
    httpMock.expectOne(APP_CONFIG.LOGIN_ENDPOINT).flush({ token: 't2', role: 'ROLE_ADMIN' });
    await p;

    expect(TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never))).toBe(true);
  });
});
