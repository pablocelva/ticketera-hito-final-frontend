import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthModalComponent } from './auth-modal.component';
import { APP_CONFIG } from '../../../core/config/app.config';

describe('AuthModalComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    sessionStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AuthModalComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('renders dialog when open and validates empty submission', () => {
    const fixture = TestBed.createComponent(AuthModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[role="dialog"]')).toBeTruthy();

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(el.textContent).toContain('Completa todos los campos obligatorios.');
  });

  it('submits login and emits authenticated + closed', () => {
    const fixture = TestBed.createComponent(AuthModalComponent);
    fixture.componentRef.setInput('open', true);
    const closedSpy = vi.fn();
    const authSpy = vi.fn();
    fixture.componentInstance.closed.subscribe(closedSpy);
    fixture.componentInstance.authenticated.subscribe(authSpy);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const emailInput = el.querySelector<HTMLInputElement>('#auth-email')!;
    const passInput = el.querySelector<HTMLInputElement>('#auth-password')!;
    emailInput.value = 'user@test.com';
    emailInput.dispatchEvent(new Event('input'));
    passInput.value = 'secret123';
    passInput.dispatchEvent(new Event('input'));

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));

    const req = httpMock.expectOne(APP_CONFIG.LOGIN_ENDPOINT);
    req.flush({ token: 'jwt-ok', id: 1, email: 'user@test.com', fullName: 'User', role: 'ROLE_USER' });

    fixture.detectChanges();
    expect(authSpy).toHaveBeenCalledTimes(1);
    expect(closedSpy).toHaveBeenCalledTimes(1);
  });

  it('switches to register tab and handles registration error', () => {
    const fixture = TestBed.createComponent(AuthModalComponent);
    fixture.componentRef.setInput('open', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const tabs = el.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs[1].click();
    fixture.detectChanges();

    const nameInput = el.querySelector<HTMLInputElement>('#auth-fullname')!;
    const emailInput = el.querySelector<HTMLInputElement>('#auth-email')!;
    const passInput = el.querySelector<HTMLInputElement>('#auth-password')!;
    nameInput.value = 'Ana';
    nameInput.dispatchEvent(new Event('input'));
    emailInput.value = 'ana@test.com';
    emailInput.dispatchEvent(new Event('input'));
    passInput.value = 'secret123';
    passInput.dispatchEvent(new Event('input'));

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    httpMock
      .expectOne('/api/v1/auth/register')
      .flush('Conflict', { status: 409, statusText: 'Conflict' });

    fixture.detectChanges();
    expect(el.textContent).toContain('Error al registrar usuario');
  });
});
