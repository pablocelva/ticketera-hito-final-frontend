import './styles/global.css';
import { EventService } from './services/event.service';
import { AuthService, type User } from './services/auth.service';
import { EventBoardView } from './views/eventBoard.view';
import { UserProfileView } from './views/userProfile.view';
import { AdminBoardView } from './views/adminBoard.view';
import { AdminEventEditorView } from './views/adminEventEditor.view';
import { createFooterElement } from './components/Footer';
import { AuthModal } from './components/AuthModal/AuthModal';
import { renderIcon } from './utils/icon.utils';
import {
  applyEventFilter,
  getAvailableCities,
  getAvailableStatuses,
  EMPTY_EVENT_FILTER,
  type EventFilter,
} from './utils/event.filter.utils';
import { filterToQuery, queryToFilter } from './utils/url.filter.utils';
import type { Event } from './models';
import { LogOut, UserPlus, Sliders, LogIn, Plus } from 'lucide';

export type ViewMode = 'lineup' | 'detail' | 'profile' | 'admin' | 'admin-editor';

let currentActiveView: ViewMode = 'lineup';
let cachedEvents: Event[] = [];
let boardViewInstance: EventBoardView | null = null;
let profileViewInstance: UserProfileView | null = null;
let adminViewInstance: AdminBoardView | null = null;
let adminEditorViewInstance: AdminEventEditorView | null = null;
let currentFilter: EventFilter = { ...EMPTY_EVENT_FILTER };

/**
 * Cambia la vista activa del layout SPA (Cartelera, Detalle, Perfil, Admin, Editor Admin).
 */
export function switchView(view: ViewMode, eventData?: Event): void {
  currentActiveView = view;

  const lineupContainer = document.getElementById('view-lineup');
  const detailContainer = document.getElementById('view-detail');
  const profileContainer = document.getElementById('view-profile');
  const adminContainer = document.getElementById('view-admin');
  const adminEditorContainer = document.getElementById('view-admin-editor');

  // Ocultar todos los contenedores de vista primero
  if (lineupContainer) lineupContainer.classList.add('hidden');
  if (detailContainer) detailContainer.classList.add('hidden');
  if (profileContainer) profileContainer.classList.add('hidden');
  if (adminContainer) adminContainer.classList.add('hidden');
  if (adminEditorContainer) adminEditorContainer.classList.add('hidden');

  if (view === 'profile') {
    if (!AuthService.isAuthenticated()) {
      AuthModal.open('signin', () => switchView('profile'));
      return;
    }
    if (profileContainer) {
      profileContainer.classList.remove('hidden');
      if (!profileViewInstance) {
        profileViewInstance = new UserProfileView(profileContainer, () => switchView('lineup'));
      }
      void profileViewInstance.render();
    }
  } else if (view === 'admin') {
    if (!AuthService.isAdmin()) {
      switchView('lineup');
      return;
    }
    if (adminContainer) {
      adminContainer.classList.remove('hidden');
      if (!adminViewInstance) {
        adminViewInstance = new AdminBoardView();
        adminViewInstance.setOnEdit((evt) => switchView('admin-editor', evt));
      }
      adminViewInstance.renderEvents(cachedEvents);
      adminViewInstance.renderAdminPanel(
        EventService.getCityOptions(cachedEvents),
        () => void refreshData(),
      );
    }
  } else if (view === 'admin-editor') {
    if (!AuthService.isAdmin()) {
      switchView('lineup');
      return;
    }
    if (adminEditorContainer) {
      adminEditorContainer.classList.remove('hidden');
      if (!adminEditorViewInstance) {
        adminEditorViewInstance = new AdminEventEditorView(adminEditorContainer, () => switchView('admin'));
      }
      void adminEditorViewInstance.render(eventData || null);
    }
  } else {
    // Vista por defecto 'lineup'
    if (lineupContainer) {
      lineupContainer.classList.remove('hidden');
      if (boardViewInstance && cachedEvents.length > 0) {
        renderLineup();
      }
    }
  }

  // Refrescar barra de navegación del header
  renderHeaderAuth(AuthService.getCurrentUser());
}

/**
 * Renderiza la barra de navegación del header con el estado de sesión y rol del usuario.
 */
function renderHeaderAuth(user: User | null): void {
  const container = document.getElementById('contenedor-auth-header');
  if (!container) return;

  const isAdmin = AuthService.isAdmin();

  const profileActiveClasses =
    currentActiveView === 'profile'
      ? 'bg-violet-600 text-white border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.4)] ring-1 ring-violet-500'
      : 'bg-zinc-900/90 text-zinc-300 hover:text-white border-zinc-800 hover:border-zinc-700';

  const adminActiveClasses =
    currentActiveView === 'admin' || currentActiveView === 'admin-editor'
      ? 'bg-amber-600 text-white border-amber-500 shadow-[0_0_12px_rgba(217,119,6,0.4)]'
      : 'bg-zinc-900/90 text-zinc-300 hover:text-white border-zinc-800 hover:border-zinc-700';

  if (user) {
    const displayName = user.fullName || user.email.split('@')[0] || 'Cliente Ticketera';
    const initials = displayName
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    const adminNavButtonHtml = isAdmin
      ? `
      <button 
        type="button" 
        id="nav-btn-admin" 
        class="h-9 px-3.5 inline-flex items-center gap-2 rounded-xl border text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-sm ${adminActiveClasses}"
      >
        ${renderIcon(Sliders, 'w-3.5 h-3.5 text-amber-400')}
        <span>Panel Admin</span>
      </button>
      <button 
        type="button" 
        id="nav-btn-create-event" 
        class="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-xl border bg-violet-950 hover:bg-violet-900 border-violet-800 text-violet-300 text-xs font-black uppercase tracking-wider transition-all cursor-pointer shadow-sm"
      >
        ${renderIcon(Plus, 'w-3.5 h-3.5 text-violet-400')}
        <span>Nuevo Evento</span>
      </button>
    `
      : '';

    container.innerHTML = `
      <div class="flex items-center gap-2.5">
        ${adminNavButtonHtml}

        <div class="h-5 w-px bg-zinc-800/80 mx-0.5"></div>

        <!-- User Badge (Acceso a Perfil y Mis Entradas) -->
        <button 
          type="button" 
          id="btn-header-user-badge" 
          class="h-9 pl-2 pr-3.5 inline-flex items-center gap-2.5 rounded-xl border transition-all cursor-pointer group shadow-sm ${profileActiveClasses}"
          title="Ver perfil y entradas"
          aria-label="Ver perfil"
        >
          <div class="w-5.5 h-5.5 rounded-lg ${
            isAdmin
              ? 'bg-gradient-to-tr from-amber-600 to-violet-600'
              : 'bg-gradient-to-tr from-violet-600 to-purple-500'
          } flex items-center justify-center text-[10px] font-black text-white shrink-0 shadow group-hover:scale-105 transition-transform">
            ${initials}
          </div>
          <span class="text-xs font-bold text-zinc-200 group-hover:text-white truncate max-w-[170px] transition-colors">
            ${displayName}
          </span>
        </button>

        <!-- Botón Cerrar Sesión -->
        <button 
          type="button" 
          id="btn-header-signout" 
          class="h-9 w-9 inline-flex items-center justify-center rounded-xl bg-zinc-900/90 hover:bg-violet-950/60 border border-zinc-800 hover:border-violet-900/80 text-zinc-400 hover:text-violet-400 transition-all cursor-pointer shadow-sm"
          title="Cerrar sesión"
          aria-label="Cerrar sesión"
        >
          ${renderIcon(LogOut, 'w-4 h-4')}
        </button>
      </div>
    `;

    container.querySelector('#nav-btn-admin')?.addEventListener('click', () => switchView('admin'));
    container.querySelector('#nav-btn-create-event')?.addEventListener('click', () => switchView('admin-editor'));
    container.querySelector('#btn-header-user-badge')?.addEventListener('click', () => switchView('profile'));
    container.querySelector('#btn-header-signout')?.addEventListener('click', () => {
      AuthService.logout();
      switchView('lineup');
    });
  } else {
    container.innerHTML = `
      <div class="flex items-center gap-2.5">
        <button 
          type="button" 
          id="btn-header-signin" 
          class="h-9 px-3.5 inline-flex items-center justify-center text-xs font-black uppercase tracking-wider text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-xl transition-colors cursor-pointer"
        >
          ${renderIcon(LogIn, 'w-3.5 h-3.5 mr-1.5')}
          <span>Iniciar sesión</span>
        </button>

        <button 
          type="button" 
          id="btn-header-signup" 
          class="h-9 px-4 inline-flex items-center justify-center gap-1.5 bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-[0_0_15px_rgba(139,92,246,0.3)] hover:scale-105 transition-all cursor-pointer"
        >
          ${renderIcon(UserPlus, 'w-3.5 h-3.5')}
          <span>Crear cuenta</span>
        </button>
      </div>
    `;

    container.querySelector('#btn-header-signin')?.addEventListener('click', () => {
      AuthModal.open('signin');
    });

    container.querySelector('#btn-header-signup')?.addEventListener('click', () => {
      AuthModal.open('signup');
    });
  }
}

function renderLineup(): void {
  if (!boardViewInstance) return;
  const visible = applyEventFilter(cachedEvents, currentFilter);
  boardViewInstance.renderFilterBar(
    getAvailableCities(cachedEvents),
    getAvailableStatuses(cachedEvents),
    currentFilter,
    (nextFilter) => {
      currentFilter = nextFilter;
      const query = filterToQuery(currentFilter);
      const url = query === '' ? window.location.pathname : `?${query}`;
      window.history.replaceState(null, '', url);
      renderLineup();
    },
  );
  boardViewInstance.renderEvents(visible);
}

async function refreshData(): Promise<void> {
  if (!boardViewInstance) return;
  boardViewInstance.showLoading();
  try {
    cachedEvents = await EventService.getAllEvents();
    renderLineup();
    if (currentActiveView === 'admin' && adminViewInstance) {
      adminViewInstance.renderEvents(cachedEvents);
    }
  } catch (error) {
    console.error('[Ticketera] Error crítico al cargar los eventos:', error);
    boardViewInstance.showError(
      'No pudimos cargar la cartelera en este momento. Verifica tu conexión e inténtalo de nuevo.',
      () => void refreshData(),
    );
  }
}

/**
 * Inicialización de la aplicación Ticketera SPA.
 */
async function bootstrap(): Promise<void> {
  boardViewInstance = new EventBoardView();

  const footerContainer = document.getElementById('contenedor-footer');
  if (footerContainer) {
    footerContainer.replaceChildren(createFooterElement());
  }

  currentFilter = queryToFilter(window.location.search);

  // Logo home click listener
  document.getElementById('brand-home-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    switchView('lineup');
  });

  // Custom SPA navigation listener
  window.addEventListener('ticketera:navigate', (event: any) => {
    const targetView = event.detail?.view;
    const evtData = event.detail?.event;
    if (
      targetView === 'profile' ||
      targetView === 'lineup' ||
      targetView === 'detail' ||
      targetView === 'admin' ||
      targetView === 'admin-editor'
    ) {
      switchView(targetView, evtData);
    }
  });

  // Suscribirse a cambios de estado de autenticación
  AuthService.onAuthStateChange((user) => {
    renderHeaderAuth(user);
  });

  await refreshData();
}

await bootstrap();