import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { firstValueFrom } from 'rxjs';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { APP_CONFIG } from './core/config/app.config';

describe('App', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should create the app shell with Ticketera brand header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('TICKETERA');
    expect(compiled.querySelector('footer')).toBeTruthy();
  });

  it('opens and closes AuthModal when clicking Ingresar', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    const loginBtn = Array.from(compiled.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Ingresar'),
    )!;
    loginBtn.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[aria-labelledby="auth-modal-title"]')).toBeTruthy();

    compiled.querySelector<HTMLButtonElement>('[aria-label="Cerrar ventana"]')!.click();
    fixture.detectChanges();
    expect(compiled.querySelector('[aria-labelledby="auth-modal-title"]')).toBeNull();
  });

  it('shows Mis Entradas, Panel Admin, and Salir when logged in as admin, then logs out', async () => {
    const loginPromise = firstValueFrom(authService.login('admin@ticketera.com', '123456'));
    httpMock.expectOne(APP_CONFIG.LOGIN_ENDPOINT).flush({
      token: 'jwt-admin',
      id: 1,
      email: 'admin@ticketera.com',
      fullName: 'Admin',
      role: 'ROLE_ADMIN',
    });
    await loginPromise;

    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain('Mis Entradas');
    expect(compiled.textContent).toContain('Panel Admin');

    const logoutBtn = Array.from(compiled.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('Salir'),
    )!;
    logoutBtn.click();
    httpMock.expectOne('/api/v1/auth/logout').flush(null);
    fixture.detectChanges();

    expect(authService.isAuthenticated()).toBe(false);
    expect(compiled.textContent).toContain('Ingresar');
  });
});
