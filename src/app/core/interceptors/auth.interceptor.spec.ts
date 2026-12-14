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
  });

  it('attaches Bearer token and silently refreshes on 401', async () => {
    const loginP = firstValueFrom(authService.login('user@test.com', '1234'));
    httpMock.expectOne('/api/v1/auth/login').flush({ token: 'expired-jwt' });
    await loginP;

    const reqP = firstValueFrom(http.get('/api/v1/users/me/tickets'));
    const firstReq = httpMock.expectOne('/api/v1/users/me/tickets');
    expect(firstReq.request.headers.get('Authorization')).toBe('Bearer expired-jwt');
    firstReq.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    const refreshReq = httpMock.expectOne('/api/v1/auth/refresh');
    refreshReq.flush({ token: 'fresh-jwt', id: 1, email: 'user@test.com', fullName: 'U', role: 'ROLE_USER' });

    const retryReq = httpMock.expectOne('/api/v1/users/me/tickets');
    expect(retryReq.request.headers.get('Authorization')).toBe('Bearer fresh-jwt');
    retryReq.flush([]);

    expect(await reqP).toEqual([]);
  });

  it('does not attach Authorization header without token', async () => {
    const reqP = firstValueFrom(http.get('/api/v1/events'));
    const req = httpMock.expectOne('/api/v1/events');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
    await reqP;
  });
});
