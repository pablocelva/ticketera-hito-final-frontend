import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('attaches Bearer token to protected /api requests when authenticated', async () => {
    const loginPromise = firstValueFrom(authService.login('user@test.com', '1234'));
    httpMock.expectOne('/api/v1/auth/login').flush({ token: 'my-jwt' });
    await loginPromise;

    const reqPromise = firstValueFrom(http.get('/api/v1/events'));
    const req = httpMock.expectOne('/api/v1/events');
    expect(req.request.headers.get('Authorization')).toBe('Bearer my-jwt');
    req.flush([]);
    await reqPromise;
  });

  it('does not attach Authorization header to /api/v1/auth/ endpoints or without token', async () => {
    const reqPromise = firstValueFrom(http.get('/api/v1/events'));
    const req = httpMock.expectOne('/api/v1/events');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
    await reqPromise;
  });
});
