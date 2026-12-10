import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, map, Observable, throwError } from 'rxjs';
import { APP_CONFIG } from '../config/app.config';
import type { AuthResponse, User } from '../models';

const TOKEN_KEY = 'ticketera_jwt_token';
const USER_KEY = 'ticketera_user_info';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly _token = signal<string | null>(this.readStorage(TOKEN_KEY));
  private readonly _user = signal<User | null>(this.loadStoredUser());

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
      .post<AuthResponse>(APP_CONFIG.LOGIN_ENDPOINT, { email: cleanEmail, password })
      .pipe(
        map((data) => this.persistSession(data, cleanEmail)),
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
      .post<AuthResponse>(endpoint, { email: cleanEmail, password, fullName: cleanName })
      .pipe(
        map((data) => this.persistSession(data, cleanEmail, cleanName)),
        catchError((err) => {
          if (err instanceof Error && err.message === 'No se recibió token de autenticación') {
            return throwError(() => err);
          }
          return throwError(() => new Error('Error al registrar usuario'));
        }),
      );
  }

  logout(): void {
    this.removeStorage(TOKEN_KEY);
    this.removeStorage(USER_KEY);
    this._token.set(null);
    this._user.set(null);
  }

  private persistSession(
    data: AuthResponse,
    fallbackEmail: string,
    fallbackName?: string,
  ): User {
    if (!data || typeof data.token !== 'string' || data.token.trim() === '') {
      throw new Error('No se recibió token de autenticación');
    }

    const user: User = {
      id: Number(data.id ?? 0),
      email: String(data.email || fallbackEmail),
      fullName: String(data.fullName || fallbackName || fallbackEmail.split('@')[0]),
      role: String(data.role || 'ROLE_USER'),
    };

    this.writeStorage(TOKEN_KEY, data.token);
    this.writeStorage(USER_KEY, JSON.stringify(user));
    this._token.set(data.token);
    this._user.set(user);
    return user;
  }

  private loadStoredUser(): User | null {
    const raw = this.readStorage(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  }

  private readStorage(key: string): string | null {
    try {
      return typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(key) : null;
    } catch {
      return null;
    }
  }

  private writeStorage(key: string, value: string): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(key, value);
      }
    } catch {
      // ignore storage errors
    }
  }

  private removeStorage(key: string): void {
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(key);
      }
    } catch {
      // ignore storage errors
    }
  }
}
