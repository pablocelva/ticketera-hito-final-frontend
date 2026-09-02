import { EventService } from '../services/event.service';
import { AuthService } from '../services/auth.service';
import { AuthModal } from '../components/AuthModal/AuthModal';
import { renderIcon } from '../utils/icon.utils';
import type { User } from '../services/auth.service';
import {
  Mail,
  ShieldCheck,
  Ticket as TicketIcon,
  QrCode,
  Printer,
  ArrowLeft,
  AlertCircle,
  LogIn,
} from 'lucide';

export class UserProfileView {
  private container: HTMLElement;
  private onNavigateToLineup?: () => void;

  constructor(container: HTMLElement, onNavigateToLineup?: () => void) {
    this.container = container;
    this.onNavigateToLineup = onNavigateToLineup;
  }

  async render(): Promise<void> {
    if (!AuthService.isAuthenticated()) {
      this.renderUnauthenticatedGate();
      return;
    }

    const currentUser = AuthService.getCurrentUser();
    this.renderSkeleton(currentUser);

    try {
      const tickets = await EventService.getMyTickets();
      this.renderProfileWithTickets(currentUser, tickets);
    } catch (err: any) {
      console.error('[Ticketera] Error al cargar los tickets del usuario:', err);
      if (!AuthService.isAuthenticated()) {
        this.renderUnauthenticatedGate();
        return;
      }
      this.renderError(currentUser, err.message || 'No pudimos cargar tus entradas.');
    }
  }

  private renderUnauthenticatedGate(): void {
    const lockIcon = renderIcon(ShieldCheck, 'w-12 h-12 text-violet-500 mb-2');
    const loginIcon = renderIcon(LogIn, 'w-4 h-4');

    this.container.innerHTML = `
      <section class="max-w-xl mx-auto my-12 bg-zinc-950 border border-zinc-800/90 rounded-2xl p-8 text-center flex flex-col items-center gap-4 shadow-2xl animate-fade-up">
        <div class="p-4 bg-zinc-900 border border-zinc-800 rounded-full">
          ${lockIcon}
        </div>
        <h2 class="text-2xl font-black uppercase tracking-tight text-white">
          Acceso a tu Cuenta
        </h2>
        <p class="text-xs text-zinc-400 max-w-md">
          Inicia sesión o crea una cuenta para ver tus entradas digitales reservadas y gestionar tus pases.
        </p>
        <div class="flex items-center gap-3 mt-2">
          <button 
            type="button" 
            id="btn-gate-signin"
            class="px-6 py-2.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider rounded-lg shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all flex items-center gap-2 cursor-pointer"
          >
            ${loginIcon}
            <span>Iniciar sesión</span>
          </button>
          <button 
            type="button" 
            id="btn-gate-lineup"
            class="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold uppercase tracking-wider rounded-lg border border-zinc-700 transition-colors cursor-pointer"
          >
            Volver a Cartelera
          </button>
        </div>
      </section>
    `;

    this.container.querySelector('#btn-gate-signin')?.addEventListener('click', () => {
      AuthModal.open('signin', () => {
        this.render();
      });
    });

    this.container.querySelector('#btn-gate-lineup')?.addEventListener('click', () => {
      if (this.onNavigateToLineup) {
        this.onNavigateToLineup();
      }
    });
  }

  private renderSkeleton(user: User | null): void {
    const initials = user?.fullName
      ? user.fullName.substring(0, 2).toUpperCase()
      : 'TK';

    this.container.innerHTML = `
      <div class="space-y-6 animate-fade-up">
        <div class="bg-zinc-950 border border-zinc-800 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-2xl bg-gradient-to-tr from-violet-700 to-zinc-800 flex items-center justify-center text-xl font-black text-white shadow-lg shrink-0">
              ${initials}
            </div>
            <div>
              <div class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-violet-950 text-violet-400 border border-violet-800 mb-1">
                ${renderIcon(ShieldCheck, 'w-3 h-3')}
                Miembro Ticketera
              </div>
              <h2 class="text-xl md:text-2xl font-black uppercase tracking-tight text-white">
                ${user?.fullName || 'Usuario'}
              </h2>
              <p class="text-xs text-zinc-400">${user?.email || 'usuario@ticketera.com'}</p>
            </div>
          </div>
        </div>

        <div class="space-y-3">
          <div class="h-6 w-48 bg-zinc-900 rounded animate-pulse"></div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="h-44 bg-zinc-950 border border-zinc-800 rounded-xl animate-pulse"></div>
            <div class="h-44 bg-zinc-950 border border-zinc-800 rounded-xl animate-pulse"></div>
          </div>
        </div>
      </div>
    `;
  }

  private renderError(user: User | null, message: string): void {
    const alertIcon = renderIcon(AlertCircle, 'w-10 h-10 text-violet-500 mb-2');

    this.container.innerHTML = `
      <div class="space-y-6 animate-fade-up">
        ${this.renderHeaderHtml(user, 0)}
        <div class="bg-zinc-950 border border-violet-900/60 rounded-2xl p-8 text-center flex flex-col items-center gap-3">
          ${alertIcon}
          <h3 class="text-lg font-black text-white uppercase tracking-tight">No pudimos cargar tus pases</h3>
          <p class="text-xs text-zinc-400 max-w-sm">${message}</p>
          <button 
            type="button" 
            id="btn-profile-retry"
            class="px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider rounded-lg shadow transition-all cursor-pointer"
          >
            Reintentar
          </button>
        </div>
      </div>
    `;

    this.container.querySelector('#btn-profile-retry')?.addEventListener('click', () => {
      this.render();
    });

    this.attachHeaderListeners();
  }

  private renderProfileWithTickets(user: User | null, tickets: any[]): void {
    const passVaultContent =
      tickets.length === 0
        ? `
        <div class="bg-zinc-950 border border-dashed border-zinc-800 rounded-2xl p-10 text-center flex flex-col items-center gap-3">
          <div class="p-4 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-600">
            ${renderIcon(TicketIcon, 'w-10 h-10 text-violet-500')}
          </div>
          <h4 class="text-base font-black text-white uppercase tracking-wider">Aún no tienes entradas reservadas</h4>
          <p class="text-xs text-zinc-400 max-w-sm">Explora nuestra cartelera de conciertos y asegura tu lugar en la primera fila.</p>
          <button 
            type="button" 
            id="btn-empty-explore-lineup" 
            class="mt-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider rounded-lg shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all cursor-pointer"
          >
            Explorar Eventos
          </button>
        </div>
      `
        : `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          ${tickets
            .map((ticket) => {
              const formattedDate = ticket.purchaseDate
                ? ticket.purchaseDate.replace('T', ' ').substring(0, 16)
                : 'Confirmado';
              const priceDisplay = ticket.unitPrice
                ? `$${Number(ticket.unitPrice).toLocaleString('es-CL')}`
                : '$0';
              return `
                <div class="bg-zinc-950 border border-zinc-800/90 hover:border-violet-600/70 transition-all rounded-xl p-5 flex flex-col justify-between relative overflow-hidden shadow-xl group">
                  <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-600 via-purple-500 to-violet-600"></div>

                  <div class="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-violet-950 text-violet-400 border border-violet-800">
                        ${renderIcon(ShieldCheck, 'w-3 h-3')}
                        Pase Válido
                      </span>
                      <h4 class="text-lg font-black text-white uppercase tracking-tight mt-1.5 line-clamp-1">
                        ${ticket.band || ticket.eventName || 'Concierto Ticketera'}
                      </h4>
                      <p class="text-xs font-bold text-violet-400 tracking-wider">
                        Código: ${ticket.code || '#' + (ticket.id || 'N/A')}
                      </p>
                    </div>
                    <div class="p-2.5 bg-zinc-900 border border-zinc-800 rounded-lg shrink-0 text-white shadow-inner">
                      ${renderIcon(QrCode, 'w-8 h-8 text-zinc-300')}
                    </div>
                  </div>

                  <div class="space-y-2 text-xs text-zinc-300 py-3 border-y border-zinc-900 my-2">
                    <div class="flex justify-between items-center text-xs">
                      <span class="text-zinc-500 font-extrabold uppercase">Titular:</span>
                      <span class="font-semibold text-zinc-200">${ticket.customerName || user?.fullName || 'Cliente'}</span>
                    </div>
                    <div class="flex justify-between items-center text-xs">
                      <span class="text-zinc-500 font-extrabold uppercase">Valor Entradas:</span>
                      <span class="font-extrabold text-emerald-400">${priceDisplay}</span>
                    </div>
                  </div>

                  <div class="flex items-center justify-between text-xs text-zinc-500 font-medium pt-1">
                    <span>${formattedDate}</span>
                    <button type="button" class="btn-print-ticket text-zinc-400 hover:text-white inline-flex items-center gap-1.5 font-bold cursor-pointer transition-colors" title="Imprimir entrada">
                      ${renderIcon(Printer, 'w-3.5 h-3.5')}
                      <span>Imprimir</span>
                    </button>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `;

    this.container.innerHTML = `
      <div class="space-y-6 animate-fade-up pb-12">
        ${this.renderHeaderHtml(user, tickets.length)}

        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-zinc-900 pb-3">
          <div>
            <div class="flex items-center gap-2 mb-1">
              ${renderIcon(TicketIcon, 'w-5 h-5 text-violet-500')}
              <h3 class="text-lg md:text-xl font-black uppercase tracking-tight text-white">
                Bóveda de Entradas Digitales
              </h3>
            </div>
            <p class="text-xs text-zinc-400">
              Tus accesos a shows y eventos independientes en un solo lugar.
            </p>
          </div>
          <div class="text-xs font-extrabold text-zinc-400 bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-800 self-start sm:self-auto">
            Entradas totales: <strong class="text-white font-black">${tickets.length}</strong>
          </div>
        </div>

        ${passVaultContent}
      </div>
    `;

    this.attachHeaderListeners();

    this.container.querySelector('#btn-empty-explore-lineup')?.addEventListener('click', () => {
      if (this.onNavigateToLineup) {
        this.onNavigateToLineup();
      }
    });

    this.container.querySelectorAll('.btn-print-ticket').forEach((btn) => {
      btn.addEventListener('click', () => {
        window.print();
      });
    });
  }

  private renderHeaderHtml(user: User | null, passCount: number): string {
    const displayName = user?.fullName || 'Cliente Ticketera';
    const initials = displayName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const backIcon = renderIcon(ArrowLeft, 'w-4 h-4');
    const mailIcon = renderIcon(Mail, 'w-3.5 h-3.5 text-zinc-400');
    const roleDisplay = AuthService.isAdmin() ? 'Administrador' : 'Cliente Registrado';

    return `
      <div class="bg-zinc-950 border border-zinc-800 rounded-2xl p-5 md:p-7 shadow-2xl relative overflow-hidden">
        <div class="absolute top-0 right-0 w-64 h-64 bg-violet-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div class="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-700 to-zinc-900 border border-violet-500/40 flex items-center justify-center text-2xl font-black text-white shadow-xl shrink-0">
              ${initials}
            </div>
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-violet-950 text-violet-400 border border-violet-800">
                  ${renderIcon(ShieldCheck, 'w-3 h-3')}
                  Miembro Ticketera
                </span>
                <span class="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-900 text-zinc-300 border border-zinc-800 font-mono">
                  ${roleDisplay}
                </span>
              </div>
              <h2 class="text-xl md:text-2xl font-black uppercase tracking-tight text-white">
                ${displayName}
              </h2>
              <div class="flex flex-wrap items-center gap-3 text-xs text-zinc-400 mt-1">
                <span class="flex items-center gap-1">
                  ${mailIcon}
                  ${user?.email || ''}
                </span>
                <span class="text-zinc-600">•</span>
                <span class="font-bold text-zinc-300">
                  Pases activos: ${passCount}
                </span>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 self-start md:self-auto">
            <button 
              type="button" 
              id="btn-profile-back-lineup"
              class="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-black uppercase tracking-wider rounded-lg border border-zinc-700 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              ${backIcon}
              <span>Volver a Cartelera</span>
            </button>
          </div>
        </div>
      </div>
    `;
  }

  private attachHeaderListeners(): void {
    this.container.querySelector('#btn-profile-back-lineup')?.addEventListener('click', () => {
      if (this.onNavigateToLineup) {
        this.onNavigateToLineup();
      }
    });
  }
}