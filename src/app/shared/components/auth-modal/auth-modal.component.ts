import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Lock, LucideAngularModule, UserPlus, X } from 'lucide-angular';
import { AuthService } from '../../../core/services/auth.service';
import { APP_CONFIG } from '../../../core/config/app.config';
import type { User } from '../../../core/models';

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleAccountsId {
  initialize(config: {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
  }): void;
  prompt(): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GoogleAccountsId } };
  }
}

export type AuthModalMode = 'login' | 'register';

@Component({
  selector: 'app-auth-modal',
  imports: [ReactiveFormsModule, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onClose()',
  },
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        (click)="onBackdropClick($event)"
      >
        <div
          class="w-full max-w-md rounded-xl bg-zinc-950 border border-zinc-800 p-6 shadow-2xl space-y-5"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-center justify-between">
            <div>
              <h2 id="auth-modal-title" class="text-lg font-black uppercase tracking-wider text-white">
                {{ mode() === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta' }}
              </h2>
              <p class="text-xs text-zinc-400 mt-0.5">
                {{ mode() === 'login' ? 'Accede para ver tus entradas o administrar eventos.' : 'Regístrate para comprar entradas en línea.' }}
              </p>
            </div>
            <button
              type="button"
              (click)="onClose()"
              aria-label="Cerrar ventana"
              class="text-zinc-400 hover:text-white transition-colors cursor-pointer p-1"
            >
              <lucide-icon [img]="XIcon" class="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div class="grid grid-cols-2 gap-1 p-1 rounded-lg bg-zinc-900 border border-zinc-800" role="tablist">
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="mode() === 'login'"
              (click)="switchMode('login')"
              class="py-1.5 text-xs font-bold uppercase tracking-wider rounded-md transition-colors cursor-pointer"
              [class]="mode() === 'login' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'"
            >
              Ingresar
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="mode() === 'register'"
              (click)="switchMode('register')"
              class="py-1.5 text-xs font-bold uppercase tracking-wider rounded-md transition-colors cursor-pointer"
              [class]="mode() === 'register' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'"
            >
              Registrarse
            </button>
          </div>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-3" novalidate>
            @if (mode() === 'register') {
              <div class="space-y-1.5">
                <label for="auth-fullname" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
                  Nombre completo
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  formControlName="fullName"
                  autocomplete="name"
                  placeholder="Tu nombre"
                  class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600"
                />
              </div>
            }

            <div class="space-y-1.5">
              <label for="auth-email" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                formControlName="email"
                autocomplete="username"
                placeholder="correo@ejemplo.com"
                class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600"
              />
            </div>

            <div class="space-y-1.5">
              <label for="auth-password" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
                Contraseña
              </label>
              <input
                id="auth-password"
                type="password"
                formControlName="password"
                [attr.autocomplete]="mode() === 'login' ? 'current-password' : 'new-password'"
                placeholder="••••••••"
                class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600"
              />
            </div>

            @if (errorMessage()) {
              <div
                role="alert"
                aria-live="polite"
                class="text-xs font-bold text-red-400 bg-red-950/70 border border-red-800/80 rounded-lg p-3"
              >
                {{ errorMessage() }}
              </div>
            }

            <button
              type="submit"
              [disabled]="submitting()"
              class="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-black text-xs uppercase tracking-wider border border-violet-500 transition-all cursor-pointer"
            >
              <lucide-icon [img]="mode() === 'login' ? LockIcon : UserPlusIcon" class="w-4 h-4" aria-hidden="true" />
              <span>{{ submitting() ? 'Procesando...' : (mode() === 'login' ? 'Acceder' : 'Crear cuenta') }}</span>
            </button>
          </form>

          <div class="relative flex items-center py-1">
            <div class="flex-grow border-t border-zinc-800"></div>
            <span class="shrink-0 mx-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
              o continúa con
            </span>
            <div class="flex-grow border-t border-zinc-800"></div>
          </div>

          <button
            type="button"
            [disabled]="submitting()"
            (click)="onGoogleSignIn()"
            class="w-full flex items-center justify-center gap-2.5 py-2.5 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 disabled:opacity-50 text-zinc-100 font-bold text-xs tracking-wide border border-zinc-700 transition-colors cursor-pointer"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            <span>Continuar con Google</span>
          </button>
        </div>
      </div>
    }
  `,
})
export class AuthModalComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  readonly open = input<boolean>(false);
  readonly closed = output<void>();
  readonly authenticated = output<User>();

  protected readonly mode = signal<AuthModalMode>('login');
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly XIcon = X;
  protected readonly LockIcon = Lock;
  protected readonly UserPlusIcon = UserPlus;

  protected readonly form = this.fb.nonNullable.group({
    fullName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  protected switchMode(nextMode: AuthModalMode): void {
    this.mode.set(nextMode);
    this.errorMessage.set(null);
  }

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  protected onClose(): void {
    if (!this.open()) return;
    this.errorMessage.set(null);
    this.form.reset();
    this.closed.emit();
  }

  protected onSubmit(): void {
    const { email, password, fullName } = this.form.getRawValue();
    if (email.trim() === '' || password === '' || (this.mode() === 'register' && fullName.trim() === '')) {
      this.errorMessage.set('Completa todos los campos obligatorios.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    const request$ =
      this.mode() === 'login'
        ? this.authService.login(email, password)
        : this.authService.register(email, password, fullName);

    request$.subscribe({
      next: (user) => {
        this.submitting.set(false);
        this.form.reset();
        this.authenticated.emit(user);
        this.closed.emit();
      },
      error: (err: unknown) => {
        this.submitting.set(false);
        this.errorMessage.set(err instanceof Error ? err.message : 'Error de autenticación');
      },
    });
  }

  protected onGoogleSignIn(): void {
    const clientId = APP_CONFIG.GOOGLE_CLIENT_ID;
    const googleId = window.google?.accounts?.id;

    if (!clientId) {
      this.errorMessage.set(
        'Configura GOOGLE_CLIENT_ID en app.config.ts (y en .env del backend) para activar Google Sign-In.',
      );
      return;
    }
    if (!googleId) {
      this.errorMessage.set('Google Identity Services aún no ha cargado. Inténtalo de nuevo.');
      return;
    }

    this.errorMessage.set(null);
    googleId.initialize({
      client_id: clientId,
      callback: (response: GoogleCredentialResponse) => {
        if (!response.credential) {
          this.errorMessage.set('No se recibió el token de Google.');
          return;
        }
        this.submitting.set(true);
        this.authService.loginWithGoogle(response.credential).subscribe({
          next: (user) => {
            this.submitting.set(false);
            this.authenticated.emit(user);
            this.closed.emit();
          },
          error: (err: unknown) => {
            this.submitting.set(false);
            this.errorMessage.set(
              err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.',
            );
          },
        });
      },
    });
    googleId.prompt();
  }
}
