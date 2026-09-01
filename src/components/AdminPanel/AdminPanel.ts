import { type Event, EventStatus } from '../../models';
import { type City, type CreateCityPayload, type UpdateCityPayload } from '../../models';
import {
  AdminRequestError,
  EventService,
  type CityOption,
  type CreateEventPayload,
  type UpdateEventPayload,
} from '../../services/event.service';
import { AdminAuthService, promptAdminLogin } from '../../services/auth.service';
import { renderIcon } from '../../utils/icon.utils';
import { isPositiveInteger } from '../../utils/validation.utils';
import { EVENT_STATUS_LABELS } from '../../utils/event.filter.utils';
import { Shield, Plus, LogOut, Save, X, MapPin, Trash2, Edit } from 'lucide';

export const ADMIN_EDITABLE_STATUSES: EventStatus[] = [
  EventStatus.SCHEDULED,
  EventStatus.ON_SALE,
  EventStatus.SOLD_OUT,
  EventStatus.CANCELED,
];

export interface AdminFormValues {
  name: string;
  artist: string;
  venue: string;
  cityId: number;
  capacity: number;
  price: number;
  eventDate: string;
  eventTime: string;
  imageUrl: string;
  featured: boolean;
  status: EventStatus;
}

export function toDateTimeLocalValue(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function validateAdminForm(values: AdminFormValues): string | null {
  if (values.name.trim() === '') {
    return 'El nombre del evento es obligatorio.';
  }
  if (values.venue.trim() === '') {
    return 'El lugar del evento es obligatorio.';
  }
  if (!Number.isInteger(values.cityId) || values.cityId <= 0) {
    return 'Selecciona una ciudad válida.';
  }
  if (!isPositiveInteger(String(values.capacity))) {
    return 'La capacidad debe ser un número entero mayor que cero.';
  }
  if (!Number.isFinite(values.price) || values.price <= 0) {
    return 'El precio debe ser un número mayor que cero.';
  }
  if (values.eventDate.trim() === '') {
    return 'La fecha del evento es obligatoria.';
  }
  if (!ADMIN_EDITABLE_STATUSES.includes(values.status)) {
    return 'El estado seleccionado no es válido.';
  }
  return null;
}

export function toEventPayload(
  values: AdminFormValues,
  editing: Event | null,
): CreateEventPayload | UpdateEventPayload {
  const eventTime =
    values.eventTime.trim() !== ''
      ? values.eventTime.trim()
      : values.eventDate.includes('T')
        ? values.eventDate.slice(11, 16)
        : '';
  const base = {
    name: values.name.trim(),
    venue: values.venue.trim(),
    capacity: values.capacity,
    artist: values.artist.trim(),
    eventDate: values.eventDate.trim(),
    eventTime,
    price: values.price,
    imageUrl: values.imageUrl.trim(),
    featured: values.featured,
    status: values.status,
  };
  if (editing !== null) {
    return base as UpdateEventPayload;
  }
  return { ...base, cityId: values.cityId };
}

export interface CityFormValues {
  code: string;
  name: string;
}

export function validateCityForm(values: CityFormValues): string | null {
  if (values.code.trim() === '') {
    return 'El código de la ciudad es obligatorio.';
  }
  if (!/^[A-Z]{2,5}$/.test(values.code.trim())) {
    return 'El código debe ser de 2 a 5 letras mayúsculas.';
  }
  if (values.name.trim() === '') {
    return 'El nombre de la ciudad es obligatorio.';
  }
  return null;
}

export function toCityPayload(
  values: CityFormValues,
  editing: City | null,
): CreateCityPayload | UpdateCityPayload {
  const base = {
    code: values.code.trim().toUpperCase(),
    name: values.name.trim(),
  };
  if (editing !== null) {
    return base as UpdateCityPayload;
  }
  return base as CreateCityPayload;
}

export interface AdminPanelOptions {
  cities: CityOption[];
  onEventSaved: (event: Event) => void;
  onCitySaved: (city: City) => void;
  onCityDeleted: (cityId: number) => void;
}

function buildAdminPanelHtml(): string {
  return `
    <section
      class="animate-fade-up rounded-xl bg-zinc-950 border border-violet-600/40 shadow-xl overflow-hidden"
      aria-label="Panel de administración"
    >
      <header class="p-4 md:p-5 border-b border-zinc-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          ${renderIcon(Shield, 'w-5 h-5 text-violet-500')}
          <h2 id="titulo-panel-admin" class="text-base md:text-lg font-black uppercase tracking-tight text-white">Panel de administración</h2>
          <span id="admin-estado" class="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-900 text-zinc-300 border border-zinc-700">Sin sesión</span>
        </div>
        <div class="flex gap-2 flex-wrap">
          <button
            type="button"
            id="btn-nuevo-evento"
            class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider border border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all duration-150 cursor-pointer"
          >
            ${renderIcon(Plus, 'w-4 h-4')}
            <span>Nuevo evento</span>
          </button>
          <button
            type="button"
            id="btn-nueva-ciudad"
            class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider border border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all duration-150 cursor-pointer"
          >
            ${renderIcon(MapPin, 'w-4 h-4')}
            <span>Nueva ciudad</span>
          </button>
          <button
            type="button"
            id="btn-salir-admin"
            hidden
            class="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold text-xs uppercase tracking-wider border border-zinc-800 transition-colors cursor-pointer"
          >
            ${renderIcon(LogOut, 'w-4 h-4')}
            <span>Salir</span>
          </button>
        </div>
      </header>

      <div id="contenedor-ciudades" class="p-4 md:p-5 border-b border-zinc-800"></div>

      <div id="contenedor-form-admin" class="p-4 md:p-5 hidden"></div>
    </section>
  `;
}

function buildAdminFormHtml(cities: CityOption[], editing: Event | null): string {
  const title = editing === null ? 'Crear nuevo evento' : `Editar: ${editing.name}`;
  const cityOptions = cities
    .map(
      (city) =>
        `<option value="${city.id}"${editing !== null && city.id === editing.cityId ? ' selected' : ''}>${city.name}</option>`,
    )
    .join('');
  const statusOptions = ADMIN_EDITABLE_STATUSES.map(
    (status) =>
      `<option value="${status}"${editing !== null && editing.status === status ? ' selected' : ''}>${EVENT_STATUS_LABELS[status]}</option>`,
  ).join('');

  return `
    <form id="form-admin-evento" class="space-y-4" novalidate>
      <p class="text-sm font-bold text-white">${title}</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-1.5">
          <label for="admin-name" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Nombre</label>
          <input type="text" id="admin-name" value="${editing?.name ?? ''}" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150" placeholder="Jazz Night" required />
        </div>
        <div class="space-y-1.5">
          <label for="admin-artist" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Artista</label>
          <input type="text" id="admin-artist" value="${editing?.artist ?? ''}" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150" placeholder="Miles Davis Quartet" />
        </div>
        <div class="space-y-1.5">
          <label for="admin-venue" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Lugar</label>
          <input type="text" id="admin-venue" value="${editing?.venue ?? ''}" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150" placeholder="Gran Teatro Lima" required />
        </div>
        <div class="space-y-1.5">
          <label for="admin-city" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Ciudad</label>
          <select id="admin-city" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-600 cursor-pointer">
            <option value="">-- Selecciona --</option>
            ${cityOptions}
          </select>
        </div>
        <div class="space-y-1.5">
          <label for="admin-capacity" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Capacidad</label>
          <input type="number" id="admin-capacity" value="${editing?.capacity ?? ''}" min="1" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150" placeholder="500" required />
        </div>
        <div class="space-y-1.5">
          <label for="admin-price" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Precio</label>
          <input type="number" id="admin-price" value="${editing?.price ?? ''}" min="0" step="0.01" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150" placeholder="25000" required />
        </div>
        <div class="space-y-1.5">
          <label for="admin-fecha" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Fecha y hora del evento</label>
          <input type="datetime-local" id="admin-fecha" value="${editing !== null ? toDateTimeLocalValue(editing.eventDate) : ''}" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150" required />
        </div>
        <div class="space-y-1.5">
          <label for="admin-hora" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Hora (opcional)</label>
          <input type="text" id="admin-hora" value="${editing?.eventTime ?? ''}" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150" placeholder="20:00" />
        </div>
        <div class="space-y-1.5">
          <label for="admin-imagen" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">URL de imagen</label>
          <input type="text" id="admin-imagen" value="${editing?.imageUrl ?? ''}" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150" placeholder="/images/jazz.webp" />
        </div>
        <div class="space-y-1.5">
          <label for="admin-status" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Estado</label>
          <select id="admin-status" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-violet-600 cursor-pointer">
            ${statusOptions}
          </select>
        </div>
        <div class="space-y-1.5 flex items-end">
          <label class="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-zinc-300 cursor-pointer mb-2.5">
            <input type="checkbox" id="admin-featured"${editing?.featured === true ? ' checked' : ''} class="w-4 h-4 accent-violet-600" />
            <span>Destacado en cartelera</span>
          </label>
        </div>
      </div>

      <div id="bloque-admin-error" class="hidden text-xs font-bold text-red-400 bg-red-950/70 border border-red-800/80 rounded-lg p-3"></div>

      <div class="flex flex-col sm:flex-row sm:items-center gap-2">
        <button
          type="submit"
          id="btn-guardar-evento"
          class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider border border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all duration-150 cursor-pointer"
        >
          ${renderIcon(Save, 'w-4 h-4')}
          <span id="btn-guardar-label">${editing === null ? 'Crear evento' : 'Guardar cambios'}</span>
        </button>
        <button
          type="button"
          id="btn-cancelar-form"
          class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold text-xs uppercase tracking-wider border border-zinc-800 transition-colors cursor-pointer"
        >
          ${renderIcon(X, 'w-4 h-4')}
          <span>Cancelar</span>
        </button>
      </div>
    </form>
  `;
}

function buildCityListHtml(cities: City[]): string {
  if (cities.length === 0) {
    return `
      <div class="space-y-4">
        <h3 class="text-sm font-bold text-white flex items-center gap-2">
          ${renderIcon(MapPin, 'w-4 h-4 text-emerald-500')}
          Ciudades
        </h3>
        <p class="text-sm text-zinc-400">No hay ciudades registradas. Crea la primera para empezar.</p>
      </div>
    `;
  }
  const cityRows = cities
    .map(
      (city) => `
        <tr class="border-b border-zinc-800 hover:bg-zinc-900/50 transition-colors">
          <td class="px-3 py-2.5 text-sm font-mono text-white">${city.code}</td>
          <td class="px-3 py-2.5 text-sm text-white">${city.name}</td>
          <td class="px-3 py-2.5 text-right">
            <div class="flex items-center justify-end gap-1.5">
              <button
                type="button"
                class="btn-editar-ciudad inline-flex items-center justify-center p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-colors cursor-pointer"
                data-city-id="${city.id}"
                data-city-code="${city.code}"
                data-city-name="${city.name}"
                aria-label="Editar ciudad ${city.name}"
              >
                ${renderIcon(Edit, 'w-4 h-4')}
              </button>
              <button
                type="button"
                class="btn-eliminar-ciudad inline-flex items-center justify-center p-1.5 rounded-lg bg-zinc-800 hover:bg-red-900/50 text-zinc-300 hover:text-red-400 transition-colors cursor-pointer"
                data-city-id="${city.id}"
                data-city-name="${city.name}"
                aria-label="Eliminar ciudad ${city.name}"
              >
                ${renderIcon(Trash2, 'w-4 h-4')}
              </button>
            </div>
          </td>
        </tr>
      `,
    )
    .join('');

  return `
    <div class="space-y-4">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-bold text-white flex items-center gap-2">
          ${renderIcon(MapPin, 'w-4 h-4 text-emerald-500')}
          Ciudades (${cities.length})
        </h3>
      </div>
      <div class="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950">
        <table class="w-full text-left">
          <thead>
            <tr class="border-b border-zinc-800 bg-zinc-900/50">
              <th class="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">Código</th>
              <th class="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">Nombre</th>
              <th class="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-zinc-400 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            ${cityRows}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function buildCityFormHtml(editing: City | null): string {
  const title = editing === null ? 'Crear nueva ciudad' : `Editar: ${editing.name}`;
  return `
    <form id="form-admin-ciudad" class="space-y-4" novalidate>
      <p class="text-sm font-bold text-white">${title}</p>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="space-y-1.5">
          <label for="admin-city-code" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Código (2-5 letras mayúsculas)</label>
          <input type="text" id="admin-city-code" value="${editing?.code ?? ''}" maxlength="5" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all duration-150" placeholder="LIM" required />
        </div>
        <div class="space-y-1.5">
          <label for="admin-city-name" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Nombre</label>
          <input type="text" id="admin-city-name" value="${editing?.name ?? ''}" class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 transition-all duration-150" placeholder="Lima" required />
        </div>
      </div>

      <div id="bloque-admin-ciudad-error" class="hidden text-xs font-bold text-red-400 bg-red-950/70 border border-red-800/80 rounded-lg p-3"></div>

      <div class="flex flex-col sm:flex-row sm:items-center gap-2">
        <button
          type="submit"
          id="btn-guardar-ciudad"
          class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs uppercase tracking-wider border border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)] transition-all duration-150 cursor-pointer"
        >
          ${renderIcon(Save, 'w-4 h-4')}
          <span id="btn-guardar-ciudad-label">${editing === null ? 'Crear ciudad' : 'Guardar cambios'}</span>
        </button>
        <button
          type="button"
          id="btn-cancelar-form-ciudad"
          class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold text-xs uppercase tracking-wider border border-zinc-800 transition-colors cursor-pointer"
        >
          ${renderIcon(X, 'w-4 h-4')}
          <span>Cancelar</span>
        </button>
      </div>
    </form>
  `;
}

export function createAdminPanelElement(options: AdminPanelOptions): HTMLElement {
  const container = document.createElement('div');
  container.innerHTML = buildAdminPanelHtml().trim();
  const section = container.firstElementChild as HTMLElement | null;
  // c8 ignore next 2 -- buildAdminPanelHtml siempre genera el section
  if (!section) {
    throw new Error('No se pudo crear el panel de administración.');
  }

  const formContainer = section.querySelector('#contenedor-form-admin') as HTMLElement | null;
  const cityListContainer = section.querySelector('#contenedor-ciudades') as HTMLElement | null;
  const tituloPanel = section.querySelector('#titulo-panel-admin') as HTMLElement | null;
  const estadoBadge = section.querySelector('#admin-estado') as HTMLElement | null;
  const btnNuevoEvento = section.querySelector('#btn-nuevo-evento') as HTMLButtonElement | null;
  const btnNuevaCiudad = section.querySelector('#btn-nueva-ciudad') as HTMLButtonElement | null;
  const btnSalir = section.querySelector('#btn-salir-admin') as HTMLButtonElement | null;

  let editingEvent: Event | null = null;
  let editingCity: City | null = null;
  let currentCities: City[] = [];

  const showError = (message: string): void => {
    // c8 ignore next -- el template siempre emite el contenedor del formulario
    if (formContainer !== null) {
      const errorBlock = formContainer.querySelector('#bloque-admin-error') as HTMLElement | null;
      // c8 ignore next -- el template siempre emite el bloque de error
      if (errorBlock !== null) {
        errorBlock.textContent = message;
        errorBlock.classList.remove('hidden');
      }
    }
  };

  const showCityError = (message: string): void => {
    // c8 ignore next -- el template siempre emite el contenedor del formulario
    if (formContainer !== null) {
      const errorBlock = formContainer.querySelector('#bloque-admin-ciudad-error') as HTMLElement | null;
      // c8 ignore next -- el template siempre emite el bloque de error de ciudad
      if (errorBlock !== null) {
        errorBlock.textContent = message;
        errorBlock.classList.remove('hidden');
      }
    }
  };

  const hideError = (): void => {
    // c8 ignore next -- el template siempre emite el contenedor del formulario
    if (formContainer !== null) {
      const errorBlock = formContainer.querySelector('#bloque-admin-error') as HTMLElement | null;
      // c8 ignore next -- el template siempre emite el bloque de error
      if (errorBlock !== null) {
        errorBlock.classList.add('hidden');
      }
    }
  };

  const hideCityError = (): void => {
    // c8 ignore next -- el template siempre emite el contenedor del formulario
    if (formContainer !== null) {
      const errorBlock = formContainer.querySelector('#bloque-admin-ciudad-error') as HTMLElement | null;
      // c8 ignore next -- el template siempre emite el bloque de error de ciudad
      if (errorBlock !== null) {
        errorBlock.classList.add('hidden');
      }
    }
  };

  const closeForm = (): void => {
    editingEvent = null;
    editingCity = null;
    // c8 ignore next -- el template siempre emite el contenedor del formulario
    if (formContainer !== null) {
      formContainer.classList.add('hidden');
      formContainer.replaceChildren();
    }
    // c8 ignore next -- el template siempre emite el título del panel
    if (tituloPanel !== null) {
      tituloPanel.textContent = 'Panel de administración';
    }
  };

  const refreshSessionUi = (): void => {
    const logged = AdminAuthService.isLoggedIn();
    // c8 ignore next -- el template siempre emite el botón Salir
    if (btnSalir !== null) {
      btnSalir.hidden = !logged;
    }
    // c8 ignore next -- el template siempre emite el badge de estado
    if (estadoBadge !== null) {
      estadoBadge.textContent = logged ? 'Sesión activa' : 'Sin sesión';
    }
  };

  const performEventSave = (
    current: Event | null,
    payload: CreateEventPayload | UpdateEventPayload,
  ): Promise<Event> => {
    return current === null
      ? EventService.createEvent(payload as CreateEventPayload)
      : EventService.updateEvent(current.id, payload as UpdateEventPayload);
  };

  const performCitySave = async (
    current: City | null,
    payload: CreateCityPayload | UpdateCityPayload,
  ): Promise<City> => {
    return current === null
      ? EventService.createCity(payload as CreateCityPayload)
      : EventService.updateCity(current.id, payload as UpdateCityPayload);
  };

  const ensureAdmin = async (): Promise<boolean> => {
    if (AdminAuthService.isLoggedIn()) {
      return true;
    }
    return promptAdminLogin();
  };

  const renderCityList = (): void => {
    // c8 ignore next -- el template siempre emite el contenedor de ciudades
    if (cityListContainer !== null) {
      cityListContainer.innerHTML = buildCityListHtml(currentCities);
      cityListContainer.querySelectorAll('.btn-editar-ciudad').forEach((btn) => {
        btn.addEventListener('click', () => {
          const cityId = Number(btn.getAttribute('data-city-id'));
          const city = currentCities.find((c) => c.id === cityId);
          // c8 ignore next -- cada botón se genera desde una ciudad existente
          if (city) {
            void openCityForm(city);
          }
        });
      });
      cityListContainer.querySelectorAll('.btn-eliminar-ciudad').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const cityId = Number(btn.getAttribute('data-city-id'));
          // c8 ignore next -- el template siempre fija data-city-name
          const cityName = btn.getAttribute('data-city-name') ?? '';
          if (!confirm(`¿Eliminar la ciudad "${cityName}"? Esta acción no se puede deshacer.`)) {
            return;
          }
          try {
            await EventService.deleteCity(cityId);
            currentCities = currentCities.filter((c) => c.id !== cityId);
            renderCityList();
            options.onCityDeleted(cityId);
          } catch (error) {
            if (error instanceof AdminRequestError && error.status === 401) {
              AdminAuthService.logout();
              const relogged = await promptAdminLogin();
              if (relogged) {
                try {
                  await EventService.deleteCity(cityId);
                  currentCities = currentCities.filter((c) => c.id !== cityId);
                  renderCityList();
                  options.onCityDeleted(cityId);
                } catch (retryError) {
                  alert(
                    retryError instanceof Error
                      ? retryError.message
                      : 'No fue posible eliminar la ciudad.',
                  );
                }
              }
            } else {
              alert(
                error instanceof Error
                  ? error.message
                  : 'No fue posible eliminar la ciudad.',
              );
            }
          }
        });
      });
    }
  };

  const wireCityForm = (host: HTMLElement, current: City | null): void => {
    const form = host.querySelector('#form-admin-ciudad') as HTMLFormElement | null;
    const codeInput = host.querySelector('#admin-city-code') as HTMLInputElement | null;
    const nameInput = host.querySelector('#admin-city-name') as HTMLInputElement | null;
    const cancelButton = host.querySelector('#btn-cancelar-form-ciudad') as HTMLButtonElement | null;
    const submitButton = host.querySelector('#btn-guardar-ciudad') as HTMLButtonElement | null;
    const submitLabel = host.querySelector('#btn-guardar-ciudad-label') as HTMLElement | null;

    // c8 ignore next 4 -- el template de ciudad siempre emite todos sus campos
    if (
      form !== null && codeInput !== null && nameInput !== null &&
      cancelButton !== null && submitButton !== null
    ) {
      form.addEventListener('submit', async (submitEvent) => {
        submitEvent.preventDefault();
        hideCityError();

        const values: CityFormValues = {
          code: codeInput.value,
          name: nameInput.value,
        };

        const invalidMessage = validateCityForm(values);
        if (invalidMessage !== null) {
          showCityError(invalidMessage);
          return;
        }

        const payload = toCityPayload(values, current);
        // c8 ignore next -- el handler solo se registra si el botón existe
        if (submitButton !== null) {
          submitButton.disabled = true;
        }
        // c8 ignore next -- el handler solo se registra si la etiqueta existe
        if (submitLabel !== null) {
          submitLabel.textContent = 'Guardando...';
        }

        try {
          const saved = await performCitySave(current, payload);
          currentCities = currentCities.filter((c) => c.id !== saved.id);
          currentCities.push(saved);
          currentCities.sort((a, b) => a.name.localeCompare(b.name));
          options.onCitySaved(saved);
          renderCityList();
          closeForm();
        } catch (error) {
          if (error instanceof AdminRequestError && error.status === 401) {
            AdminAuthService.logout();
            const relogged = await promptAdminLogin();
            if (relogged) {
              try {
                const retried = await performCitySave(current, payload);
                currentCities = currentCities.filter((c) => c.id !== retried.id);
                currentCities.push(retried);
                currentCities.sort((a, b) => a.name.localeCompare(b.name));
                options.onCitySaved(retried);
                renderCityList();
                closeForm();
              } catch (retryError) {
                showCityError(
                  retryError instanceof Error
                    ? retryError.message
                    : 'No fue posible guardar la ciudad.',
                );
              }
            } else {
              showCityError('Acceso cancelado. No se guardaron cambios.');
            }
          } else {
            showCityError(
              error instanceof Error
                ? error.message
                : 'No fue posible guardar la ciudad.',
            );
          }
        } finally {
          // c8 ignore next -- el handler solo se registra si el botón existe
          if (submitButton !== null) {
            submitButton.disabled = false;
          }
          // c8 ignore next -- el handler solo se registra si la etiqueta existe
          if (submitLabel !== null) {
            submitLabel.textContent = current === null ? 'Crear ciudad' : 'Guardar cambios';
          }
        }
      });

      cancelButton.addEventListener('click', closeForm);
    }
  };

  const wireForm = (host: HTMLElement, current: Event | null): void => {
    const form = host.querySelector('#form-admin-evento') as HTMLFormElement | null;
    const nameInput = host.querySelector('#admin-name') as HTMLInputElement | null;
    const artistInput = host.querySelector('#admin-artist') as HTMLInputElement | null;
    const venueInput = host.querySelector('#admin-venue') as HTMLInputElement | null;
    const citySelect = host.querySelector('#admin-city') as HTMLSelectElement | null;
    const capacityInput = host.querySelector('#admin-capacity') as HTMLInputElement | null;
    const priceInput = host.querySelector('#admin-price') as HTMLInputElement | null;
    const fechaInput = host.querySelector('#admin-fecha') as HTMLInputElement | null;
    const horaInput = host.querySelector('#admin-hora') as HTMLInputElement | null;
    const imagenInput = host.querySelector('#admin-imagen') as HTMLInputElement | null;
    const featuredInput = host.querySelector('#admin-featured') as HTMLInputElement | null;
    const statusSelect = host.querySelector('#admin-status') as HTMLSelectElement | null;
    const cancelButton = host.querySelector('#btn-cancelar-form') as HTMLButtonElement | null;
    const submitButton = host.querySelector('#btn-guardar-evento') as HTMLButtonElement | null;
    const submitLabel = host.querySelector('#btn-guardar-label') as HTMLElement | null;

    // c8 ignore next 7 -- el template de evento siempre emite todos sus campos
    if (
      form !== null && nameInput !== null && artistInput !== null &&
      venueInput !== null && citySelect !== null && capacityInput !== null &&
      priceInput !== null && fechaInput !== null && horaInput !== null &&
      imagenInput !== null && featuredInput !== null && statusSelect !== null &&
      cancelButton !== null && submitButton !== null
    ) {
      form.addEventListener('submit', async (submitEvent) => {
        submitEvent.preventDefault();
        hideError();

        const values: AdminFormValues = {
          name: nameInput.value,
          artist: artistInput.value,
          venue: venueInput.value,
          cityId: Number(citySelect.value),
          capacity: Number(capacityInput.value),
          price: Number(priceInput.value),
          eventDate: fechaInput.value,
          eventTime: horaInput.value,
          imageUrl: imagenInput.value,
          featured: featuredInput.checked,
          status: statusSelect.value as EventStatus,
        };

        const invalidMessage = validateAdminForm(values);
        if (invalidMessage !== null) {
          showError(invalidMessage);
          return;
        }

        const payload = toEventPayload(values, current);
        // c8 ignore next -- el handler solo se registra si el botón existe
        if (submitButton !== null) {
          submitButton.disabled = true;
        }
        // c8 ignore next -- el handler solo se registra si la etiqueta existe
        if (submitLabel !== null) {
          submitLabel.textContent = 'Guardando...';
        }

        try {
          const saved = await performEventSave(current, payload);
          options.onEventSaved(saved);
          closeForm();
        } catch (error) {
          if (error instanceof AdminRequestError && error.status === 401) {
            AdminAuthService.logout();
            const relogged = await promptAdminLogin();
            if (relogged) {
              try {
                const retried = await performEventSave(current, payload);
                options.onEventSaved(retried);
                closeForm();
              } catch (retryError) {
                showError(
                  retryError instanceof Error
                    ? retryError.message
                    : 'No fue posible guardar el evento.',
                );
              }
            } else {
              showError('Acceso cancelado. No se guardaron cambios.');
            }
          } else {
            showError(
              error instanceof Error
                ? error.message
                : 'No fue posible guardar el evento.',
            );
          }
        } finally {
          // c8 ignore next -- el handler solo se registra si el botón existe
          if (submitButton !== null) {
            submitButton.disabled = false;
          }
          // c8 ignore next -- el handler solo se registra si la etiqueta existe
          if (submitLabel !== null) {
            submitLabel.textContent = current === null ? 'Crear evento' : 'Guardar cambios';
          }
        }
      });

      cancelButton.addEventListener('click', closeForm);
    }
  };

  const openEventForm = async (target: Event | null): Promise<void> => {
    const ok = await ensureAdmin();
    if (!ok) {
      return;
    }
    refreshSessionUi();
    editingEvent = target;
    editingCity = null;
    const citiesForForm = currentCities.length > 0 ? currentCities : options.cities;
    if (formContainer !== null) {
      formContainer.replaceChildren();
      formContainer.innerHTML = buildAdminFormHtml(citiesForForm, editingEvent);
      formContainer.classList.remove('hidden');
      wireForm(formContainer, editingEvent);
      formContainer.scrollIntoView({ behavior: 'smooth' });
    }
    // c8 ignore next -- el template siempre emite el título del panel
    if (tituloPanel !== null) {
      tituloPanel.textContent =
        target === null
          ? 'Panel de administración · Nuevo evento'
          : 'Panel de administración · Editar evento';
    }
  };

  const openCityForm = async (target: City | null): Promise<void> => {
    const ok = await ensureAdmin();
    if (!ok) {
      return;
    }
    refreshSessionUi();
    editingCity = target;
    editingEvent = null;
    // c8 ignore next -- el template siempre emite el contenedor del formulario
    if (formContainer !== null) {
      formContainer.replaceChildren();
      formContainer.innerHTML = buildCityFormHtml(editingCity);
      formContainer.classList.remove('hidden');
      wireCityForm(formContainer, editingCity);
      formContainer.scrollIntoView({ behavior: 'smooth' });
    }
    // c8 ignore next -- el template siempre emite el título del panel
    if (tituloPanel !== null) {
      tituloPanel.textContent =
        target === null
          ? 'Panel de administración · Nueva ciudad'
          : `Panel de administración · Editar ciudad: ${target.name}`;
    }
  };

  // Cargar ciudades iniciales
  EventService.getAllCities()
    .then((cities) => {
      currentCities = cities;
      currentCities.sort((a, b) => a.name.localeCompare(b.name));
      renderCityList();
    })
    .catch(() => {
      currentCities = [];
      renderCityList();
    });

  // c8 ignore next -- el template siempre emite botones del header
  if (btnNuevoEvento !== null && btnNuevaCiudad !== null && btnSalir !== null) {
    btnNuevoEvento.addEventListener('click', () => void openEventForm(null));
    btnNuevaCiudad.addEventListener('click', () => void openCityForm(null));
    btnSalir.addEventListener('click', () => {
      AdminAuthService.logout();
      refreshSessionUi();
      closeForm();
    });
  }

  section.addEventListener('admin:edit', (evt: unknown) => {
    void openEventForm((evt as CustomEvent<Event | null>).detail);
  });

  refreshSessionUi();

  return section;
}