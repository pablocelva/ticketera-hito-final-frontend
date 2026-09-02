import { renderIcon } from '../../utils/icon.utils';
import { X, Lock, UserPlus, LogIn } from 'lucide';
import { AuthService } from '../../services/auth.service';

export interface AuthModalOptions {
  initialTab?: 'signin' | 'signup';
  onSuccess?: () => void;
  onCancel?: () => void;
}

export class AuthModal {
  private static activeOverlay: HTMLElement | null = null;
  private static currentTab: 'signin' | 'signup' = 'signin';
  private static currentOnSuccess: (() => void) | null = null;

  static open(
    tabOrOptions?: 'signin' | 'signup' | AuthModalOptions,
    onSuccessCb?: () => void,
  ): void {
    let tab: 'signin' | 'signup' = 'signin';
    let onSuccess: (() => void) | undefined = onSuccessCb;

    if (typeof tabOrOptions === 'string') {
      tab = tabOrOptions;
    } else if (typeof tabOrOptions === 'object' && tabOrOptions !== null) {
      if (tabOrOptions.initialTab) tab = tabOrOptions.initialTab;
      if (tabOrOptions.onSuccess) onSuccess = tabOrOptions.onSuccess;
    }

    this.currentTab = tab;
    this.currentOnSuccess = onSuccess || null;

    if (this.activeOverlay) {
      this.close();
    }

    const overlay = document.createElement('div');
    overlay.id = 'auth-modal-root';
    overlay.className =
      'fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    overlay.appendChild(this.createModalElement());
    document.body.appendChild(overlay);
    this.activeOverlay = overlay;

    setTimeout(() => {
      const firstInput = overlay.querySelector('input') as HTMLInputElement | null;
      firstInput?.focus();
    }, 100);
  }

  static close(): void {
    if (this.activeOverlay) {
      this.activeOverlay.remove();
      this.activeOverlay = null;
    }
  }

  private static createModalElement(): HTMLElement {
    const modal = document.createElement('div');
    modal.className =
      'w-full max-w-sm bg-zinc-950 border border-violet-800/80 rounded-2xl p-6 shadow-2xl relative overflow-hidden space-y-4';

    const bgGlow = document.createElement('div');
    bgGlow.className =
      'absolute top-0 right-0 w-32 h-32 bg-violet-600/10 rounded-full blur-3xl pointer-events-none';
    modal.appendChild(bgGlow);

    // Header
    const header = document.createElement('div');
    header.className = 'flex items-center justify-between border-b border-zinc-900 pb-3';

    const titleDiv = document.createElement('div');
    titleDiv.className = 'flex items-center gap-2';
    titleDiv.innerHTML = `
      ${renderIcon(Lock, 'w-4 h-4 text-violet-500')}
      <h2 id="modal-title" class="text-sm font-black uppercase tracking-tight text-white">Acceso a Ticketera</h2>
    `;

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'text-zinc-400 hover:text-white transition-colors cursor-pointer p-1';
    closeBtn.innerHTML = renderIcon(X, 'w-5 h-5');
    closeBtn.setAttribute('aria-label', 'Cerrar');
    closeBtn.addEventListener('click', () => this.close());

    header.appendChild(titleDiv);
    header.appendChild(closeBtn);
    modal.appendChild(header);

    // Tab buttons
    const tabsContainer = document.createElement('div');
    tabsContainer.className = 'grid grid-cols-2 gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800/80';

    const signinTabBtn = document.createElement('button');
    signinTabBtn.type = 'button';
    signinTabBtn.id = 'tab-btn-signin';
    signinTabBtn.className = `py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
      this.currentTab === 'signin'
        ? 'bg-violet-600 text-white shadow'
        : 'text-zinc-400 hover:text-white'
    }`;
    signinTabBtn.innerHTML = `${renderIcon(LogIn, 'w-3.5 h-3.5')}<span>Iniciar sesión</span>`;

    const signupTabBtn = document.createElement('button');
    signupTabBtn.type = 'button';
    signupTabBtn.id = 'tab-btn-signup';
    signupTabBtn.className = `py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
      this.currentTab === 'signup'
        ? 'bg-violet-600 text-white shadow'
        : 'text-zinc-400 hover:text-white'
    }`;
    signupTabBtn.innerHTML = `${renderIcon(UserPlus, 'w-3.5 h-3.5')}<span>Crear cuenta</span>`;

    signinTabBtn.addEventListener('click', () => this.switchTab('signin'));
    signupTabBtn.addEventListener('click', () => this.switchTab('signup'));

    tabsContainer.appendChild(signinTabBtn);
    tabsContainer.appendChild(signupTabBtn);
    modal.appendChild(tabsContainer);

    // Error / Success alert container
    const alertBox = document.createElement('div');
    alertBox.id = 'modal-alert';
    alertBox.className = 'hidden text-xs font-bold p-3 rounded-lg border';
    modal.appendChild(alertBox);

    // Form Sign In
    const signinForm = document.createElement('form');
    signinForm.id = 'form-auth-signin';
    signinForm.className = `space-y-3 ${this.currentTab === 'signin' ? '' : 'hidden'}`;
    signinForm.innerHTML = `
      <div class="space-y-1">
        <label for="signin-email" class="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">Email</label>
        <input type="email" id="signin-email" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600" placeholder="ejemplo@email.com" required />
      </div>
      <div class="space-y-1">
        <label for="signin-password" class="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">Contraseña</label>
        <input type="password" id="signin-password" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600" placeholder="••••••••" required />
      </div>
      <button type="submit" id="btn-submit-signin" class="w-full py-2.5 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider border border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all cursor-pointer flex items-center justify-center gap-2 mt-2">
        ${renderIcon(LogIn, 'w-4 h-4')}
        <span>Acceder</span>
      </button>
    `;
    signinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = (signinForm.querySelector('#signin-email') as HTMLInputElement).value.trim();
      const password = (signinForm.querySelector('#signin-password') as HTMLInputElement).value;
      const submitBtn = signinForm.querySelector('#btn-submit-signin') as HTMLButtonElement;

      try {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Accediendo...';
        await AuthService.login(email, password);
        this.close();
        if (this.currentOnSuccess) this.currentOnSuccess();
      } catch (err: any) {
        this.showAlert(err.message || 'Error al iniciar sesión', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `${renderIcon(LogIn, 'w-4 h-4')}<span>Acceder</span>`;
      }
    });
    modal.appendChild(signinForm);

    // Form Sign Up
    const signupForm = document.createElement('form');
    signupForm.id = 'form-auth-signup';
    signupForm.className = `space-y-3 ${this.currentTab === 'signup' ? '' : 'hidden'}`;
    signupForm.innerHTML = `
      <div class="space-y-1">
        <label for="signup-fullname" class="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">Nombre Completo</label>
        <input type="text" id="signup-fullname" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600" placeholder="Tu nombre y apellido" required />
      </div>
      <div class="space-y-1">
        <label for="signup-email" class="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">Email</label>
        <input type="email" id="signup-email" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600" placeholder="ejemplo@email.com" required />
      </div>
      <div class="space-y-1">
        <label for="signup-password" class="block text-[11px] font-bold uppercase tracking-wider text-zinc-300">Contraseña</label>
        <input type="password" id="signup-password" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600" placeholder="••••••••" required />
      </div>
      <button type="submit" id="btn-submit-signup" class="w-full py-2.5 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider border border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all cursor-pointer flex items-center justify-center gap-2 mt-2">
        ${renderIcon(UserPlus, 'w-4 h-4')}
        <span>Registrarse</span>
      </button>
    `;
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fullName = (signupForm.querySelector('#signup-fullname') as HTMLInputElement).value.trim();
      const email = (signupForm.querySelector('#signup-email') as HTMLInputElement).value.trim();
      const password = (signupForm.querySelector('#signup-password') as HTMLInputElement).value;
      const submitBtn = signupForm.querySelector('#btn-submit-signup') as HTMLButtonElement;

      try {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Registrando...';
        await AuthService.register(email, password, fullName);
        this.close();
        if (this.currentOnSuccess) this.currentOnSuccess();
      } catch (err: any) {
        this.showAlert(err.message || 'Error al registrar usuario', 'error');
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = `${renderIcon(UserPlus, 'w-4 h-4')}<span>Registrarse</span>`;
      }
    });
    modal.appendChild(signupForm);

    // Overlay click to close
    modal.addEventListener('click', (e) => e.stopPropagation());

    return modal;
  }

  private static switchTab(tab: 'signin' | 'signup'): void {
    this.currentTab = tab;
    if (!this.activeOverlay) return;

    const signinBtn = this.activeOverlay.querySelector('#tab-btn-signin') as HTMLElement;
    const signupBtn = this.activeOverlay.querySelector('#tab-btn-signup') as HTMLElement;
    const signinForm = this.activeOverlay.querySelector('#form-auth-signin') as HTMLElement;
    const signupForm = this.activeOverlay.querySelector('#form-auth-signup') as HTMLElement;
    const alertBox = this.activeOverlay.querySelector('#modal-alert') as HTMLElement;

    if (alertBox) alertBox.classList.add('hidden');

    if (tab === 'signin') {
      signinBtn.className =
        'py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-violet-600 text-white shadow';
      signupBtn.className =
        'py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer text-zinc-400 hover:text-white';
      signinForm.classList.remove('hidden');
      signupForm.classList.add('hidden');
    } else {
      signupBtn.className =
        'py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer bg-violet-600 text-white shadow';
      signinBtn.className =
        'py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer text-zinc-400 hover:text-white';
      signupForm.classList.remove('hidden');
      signinForm.classList.add('hidden');
    }
  }

  private static showAlert(message: string, type: 'error' | 'success'): void {
    if (!this.activeOverlay) return;
    const alertBox = this.activeOverlay.querySelector('#modal-alert') as HTMLElement;
    if (alertBox) {
      alertBox.textContent = message;
      alertBox.classList.remove('hidden');
      if (type === 'error') {
        alertBox.className =
          'text-xs font-bold p-3 rounded-lg border text-red-400 bg-red-950/70 border-red-800/80';
      } else {
        alertBox.className =
          'text-xs font-bold p-3 rounded-lg border text-emerald-400 bg-emerald-950/70 border-emerald-800/80';
      }
    }
  }
}

export function promptAuthModal(callbacks: { onSuccess?: () => void; onCancel?: () => void }): void {
  AuthModal.open({
    onSuccess: callbacks.onSuccess,
    onCancel: callbacks.onCancel,
  });
}