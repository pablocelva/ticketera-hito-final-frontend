import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, firstValueFrom, map, Observable, of, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app.config';
import type { AuthResponse, User } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly _token = signal<string | null>(null);
  private readonly _user = signal<User | null>(null);

  readonly user = this._user.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this._token() && this._user()));
  readonly isAdmin = computed(() => {
    const current = this._user();
    if (!current) return false;
    const role = (current.role || '').toUpperCase();
    return (
      role === 'ROLE_ADMIN' ||
      role === 'ADMIN' ||
      current.email === 'admin@ticketera.com' ||
      current.email === 'admin@mail.com'
    );
  });

  getToken(): string | null {
    return this._token();
  }

  login(email: string, password: string): Observable<User> {
    const cleanEmail = email.trim();
    if (cleanEmail === '' || password === '') {
      return throwError(() => new Error('Email y contraseña son obligatorios'));
    }

    return this.http
      .post<AuthResponse>(
        APP_CONFIG.LOGIN_ENDPOINT,
        { email: cleanEmail, password },
        { withCredentials: true },
      )
      .pipe(
        map((data) => this.setSession(data, cleanEmail)),
        catchError((err) => {
          if (err instanceof Error && err.message === 'No se recibió token de autenticación') {
            return throwError(() => err);
          }
          return throwError(() => new Error('Credenciales inválidas'));
        }),
      );
  }

  register(email: string, password: string, fullName: string): Observable<User> {
    const cleanEmail = email.trim();
    const cleanName = fullName.trim();
    if (cleanEmail === '' || password === '' || cleanName === '') {
      return throwError(() => new Error('Todos los campos son obligatorios'));
    }

    const endpoint = APP_CONFIG.LOGIN_ENDPOINT.replace('/login', '/register');
    return this.http
      .post<AuthResponse>(
        endpoint,
        { email: cleanEmail, password, fullName: cleanName },
        { withCredentials: true },
      )
      .pipe(
        map((data) => this.setSession(data, cleanEmail, cleanName)),
        catchError((err) => {
          if (err instanceof Error && err.message === 'No se recibió token de autenticación') {
            return throwError(() => err);
          }
          return throwError(() => new Error('Error al registrar usuario'));
        }),
      );
  }

  loginWithGoogle(idToken: string): Observable<User> {
    if (!idToken || idToken.trim() === '') {
      return throwError(() => new Error('Token de Google inválido'));
    }
    const endpoint = APP_CONFIG.LOGIN_ENDPOINT.replace('/login', '/google');
    return this.http
      .post<AuthResponse>(endpoint, { idToken }, { withCredentials: true })
      .pipe(
        map((data) => this.setSession(data, data.email ?? '')),
        catchError(() => throwError(() => new Error('No se pudo iniciar sesión con Google'))),
      );
  }

  refreshSession(): Observable<User | null> {
    const endpoint = APP_CONFIG.LOGIN_ENDPOINT.replace('/login', '/refresh');
    return this.http.post<AuthResponse>(endpoint, {}, { withCredentials: true }).pipe(
      map((data) => this.setSession(data, data.email ?? '')),
      catchError(() => {
        this.clearMemorySession();
        return of(null);
      }),
    );
  }

  restoreSession(): Promise<void> {
    return firstValueFrom(this.refreshSession()).then(() => undefined);
  }

  logout(): void {
    const endpoint = APP_CONFIG.LOGIN_ENDPOINT.replace('/login', '/logout');
    this.clearMemorySession();
    this.http.post<void>(endpoint, {}, { withCredentials: true }).subscribe({
      error: () => undefined,
    });
  }

  private clearMemorySession(): void {
    this._token.set(null);
    this._user.set(null);
  }

  private setSession(data: AuthResponse, fallbackEmail: string, fallbackName?: string): User {
    if (!data || typeof data.token !== 'string' || data.token.trim() === '') {
      throw new Error('No se recibió token de autenticación');
    }

    const user: User = {
      id: Number(data.id ?? 0),
      email: String(data.email || fallbackEmail),
      fullName: String(data.fullName || fallbackName || fallbackEmail.split('@')[0]),
      role: String(data.role || 'ROLE_USER'),
    };

    this._token.set(data.token);
    this._user.set(user);
    return user;
  }
}
