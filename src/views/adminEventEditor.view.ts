import { EventService } from '../services/event.service';
import { AuthService } from '../services/auth.service';
import { renderIcon } from '../utils/icon.utils';
import { EventStatus, type Event, type City } from '../models';
import {
  ArrowLeft,
  Sparkles,
  MapPin,
  Calendar,
  Ticket,
  Upload,
  CheckCircle2,
  AlertCircle,
} from 'lucide';

const PRESET_IMAGES = [
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800',
  'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800',
  'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=800',
  'https://images.unsplash.com/photo-1465847899084-d164df4dedc6?w=800',
];

export class AdminEventEditorView {
  private container: HTMLElement;
  private onNavigateBack: () => void;
  private editingEvent: Event | null = null;
  private cities: City[] = [];
  private selectedCityId: number = 1;
  private selectedCoverUrl: string = PRESET_IMAGES[0];
  private isSaving: boolean = false;
  private errorMessage: string | null = null;

  constructor(container: HTMLElement, onNavigateBack: () => void) {
    this.container = container;
    this.onNavigateBack = onNavigateBack;
  }

  async render(event: Event | null = null): Promise<void> {
    this.editingEvent = event;
    this.errorMessage = null;

    if (!AuthService.isAdmin()) {
      this.container.innerHTML = `
        <div class="max-w-md mx-auto my-16 bg-zinc-950 border border-violet-900/80 rounded-2xl p-8 text-center text-zinc-300 shadow-2xl">
          <h3 class="text-xl font-black text-white uppercase mb-2">Acceso Denegado</h3>
          <p class="text-xs text-zinc-400 mb-4">Debes iniciar sesión como administrador para acceder al editor de eventos.</p>
          <button id="btn-editor-unauth-back" class="px-4 py-2 bg-zinc-900 text-xs font-bold rounded-lg border border-zinc-700 hover:bg-zinc-800 cursor-pointer text-white">
            Volver a Cartelera
          </button>
        </div>
      `;
      this.container.querySelector('#btn-editor-unauth-back')?.addEventListener('click', () => this.onNavigateBack());
      return;
    }

    this.renderLoading();

    try {
      this.cities = await EventService.getAllCities();

      if (this.editingEvent) {
        this.selectedCityId = this.editingEvent.cityId || (this.cities.length > 0 ? this.cities[0].id : 1);
        this.selectedCoverUrl = this.editingEvent.imageUrl || PRESET_IMAGES[0];
      } else {
        this.selectedCityId = this.cities.length > 0 ? this.cities[0].id : 1;
        this.selectedCoverUrl = PRESET_IMAGES[0];
      }

      this.renderForm();
    } catch (err: any) {
      console.error('[Ticketera-Admin] Error al inicializar el editor:', err);
      this.container.innerHTML = `
        <div class="p-8 text-center bg-zinc-950 border border-violet-900 rounded-2xl">
          <p class="text-violet-400 text-sm font-bold">${err.message || 'No se pudo cargar el editor.'}</p>
          <button id="btn-editor-retry" class="mt-4 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs font-bold">Reintentar</button>
        </div>
      `;
      this.container.querySelector('#btn-editor-retry')?.addEventListener('click', () => this.render(event));
    }
  }

  private renderLoading(): void {
    this.container.innerHTML = `
      <div class="max-w-6xl mx-auto py-8 animate-pulse space-y-6">
        <div class="h-10 w-48 bg-zinc-900 rounded-lg"></div>
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-7 h-96 bg-zinc-950 rounded-2xl border border-zinc-800"></div>
          <div class="lg:col-span-5 h-96 bg-zinc-950 rounded-2xl border border-zinc-800"></div>
        </div>
      </div>
    `;
  }

  private renderForm(): void {
    const isEdit = this.editingEvent !== null;
    const pageTitle = isEdit
      ? `Editar Evento: ${this.editingEvent?.name || ''}`
      : 'Publicar Nuevo Evento';
    const pageSubtitle = isEdit
      ? `Código: ${this.editingEvent?.code || '#' + this.editingEvent?.id}`
      : 'Llena los datos para publicar una fecha en la cartelera';

    const currentName = this.editingEvent?.name || '';
    const currentArtist = this.editingEvent?.artist || '';
    const currentCode = this.editingEvent?.code || `TCK-${Math.floor(100 + Math.random() * 900)}`;
    const currentVenue = this.editingEvent?.venue || '';
    const currentDate = this.editingEvent?.eventDate
      ? new Date(this.editingEvent.eventDate).toISOString().substring(0, 10)
      : '2026-11-20';
    const currentTime = this.editingEvent?.eventTime || '20:00';
    const currentPrice = this.editingEvent?.price || 15000;
    const currentCapacity = this.editingEvent?.capacity || 200;
    const currentStatus = this.editingEvent?.status || EventStatus.SCHEDULED;
    const currentFeatured = this.editingEvent?.featured || false;

    const errorHtml = this.errorMessage
      ? `
      <div class="p-4 rounded-xl bg-red-950/80 border border-red-800 text-red-300 text-xs font-bold flex items-center gap-3 animate-fade-up">
        ${renderIcon(AlertCircle, 'w-5 h-5 shrink-0 text-red-400')}
        <span>${this.errorMessage}</span>
      </div>
    `
      : '';

    this.container.innerHTML = `
      <div class="max-w-6xl mx-auto py-4 sm:py-8 space-y-8 animate-fade-up pb-24">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-5">
          <div class="flex items-center gap-4">
            <button 
              type="button" 
              id="btn-editor-back" 
              class="p-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 hover:text-white rounded-xl border border-zinc-800 hover:border-zinc-700 transition-colors flex items-center gap-2 cursor-pointer text-xs font-bold uppercase tracking-wider"
            >
              ${renderIcon(ArrowLeft, 'w-4 h-4')}
              <span>Volver a Admin</span>
            </button>
            <div>
              <h1 class="text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2">
                <span class="w-3 h-3 rounded-full bg-violet-500 animate-pulse"></span>
                ${pageTitle}
              </h1>
              <p class="text-xs text-zinc-400 font-medium">${pageSubtitle}</p>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <span class="px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-lg text-[11px] font-mono text-violet-400">
              Modo Editor Admin
            </span>
          </div>
        </div>

        ${errorHtml}

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div class="lg:col-span-7 bg-zinc-950 border border-zinc-800/80 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6">
            <form id="form-event-editor" class="space-y-6">
              
              <div>
                <h3 class="text-xs font-black uppercase tracking-widest text-violet-400 mb-4 flex items-center gap-2">
                  ${renderIcon(Sparkles, 'w-3.5 h-3.5')}
                  Datos Principales del Evento
                </h3>
                
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div class="sm:col-span-2">
                    <label class="block font-black uppercase text-zinc-300 mb-1">Nombre del Evento</label>
                    <input 
                      type="text" 
                      id="editor-input-name" 
                      required 
                      value="${currentName}" 
                      placeholder="Ej: Noche de Jazz & Funk"
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white font-medium focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all"
                    />
                  </div>

                  <div>
                    <label class="block font-black uppercase text-zinc-300 mb-1">Artista / Banda Principal</label>
                    <input 
                      type="text" 
                      id="editor-input-artist" 
                      required 
                      value="${currentArtist}" 
                      placeholder="Ej: Mapocho Orquesta"
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white font-medium focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all"
                    />
                  </div>

                  <div>
                    <label class="block font-black uppercase text-zinc-300 mb-1">Código del Evento</label>
                    <input 
                      type="text" 
                      id="editor-input-code" 
                      required 
                      value="${currentCode}" 
                      placeholder="TCK-101"
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white font-mono uppercase focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all"
                    />
                  </div>

                  <div>
                    <label class="block font-black uppercase text-zinc-300 mb-1">Fecha</label>
                    <input 
                      type="date" 
                      id="editor-input-date" 
                      required 
                      value="${currentDate}"
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all"
                    />
                  </div>

                  <div>
                    <label class="block font-black uppercase text-zinc-300 mb-1">Hora</label>
                    <input 
                      type="text" 
                      id="editor-input-time" 
                      required 
                      value="${currentTime}"
                      placeholder="21:00 hrs"
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div class="pt-4 border-t border-zinc-900">
                <h3 class="text-xs font-black uppercase tracking-widest text-violet-400 mb-4 flex items-center gap-2">
                  ${renderIcon(MapPin, 'w-3.5 h-3.5')}
                  Ubicación y Recinto
                </h3>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label class="block font-black uppercase text-zinc-300 mb-1">Ciudad</label>
                    <select 
                      id="editor-select-city" 
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all cursor-pointer font-medium"
                    >
                      ${this.cities
                        .map(
                          (c) =>
                            `<option value="${c.id}" ${c.id === this.selectedCityId ? 'selected' : ''}>${c.name}</option>`,
                        )
                        .join('')}
                    </select>
                  </div>

                  <div>
                    <label class="block font-black uppercase text-zinc-300 mb-1">Recinto / Recinto Escénico</label>
                    <input 
                      type="text" 
                      id="editor-input-venue" 
                      required 
                      value="${currentVenue}"
                      placeholder="Ej: Club Subterráneo"
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all"
                    />
                  </div>
                </div>
              </div>

              <div class="pt-4 border-t border-zinc-900">
                <h3 class="text-xs font-black uppercase tracking-widest text-violet-400 mb-4 flex items-center gap-2">
                  ${renderIcon(Ticket, 'w-3.5 h-3.5')}
                  Aforo y Precio de Entradas
                </h3>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <label class="block font-black uppercase text-zinc-300 mb-1">Precio Entradas ($)</label>
                    <input 
                      type="number" 
                      id="editor-input-price" 
                      required 
                      min="1000" 
                      step="500"
                      value="${currentPrice}"
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-emerald-400 font-bold focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                    />
                  </div>

                  <div>
                    <label class="block font-black uppercase text-zinc-300 mb-1">Aforo Total</label>
                    <input 
                      type="number" 
                      id="editor-input-capacity" 
                      required 
                      min="1" 
                      max="100000"
                      value="${currentCapacity}"
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white font-bold focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all"
                    />
                  </div>

                  <div>
                    <label class="block font-black uppercase text-zinc-300 mb-1">Estado</label>
                    <select 
                      id="editor-select-status" 
                      class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all cursor-pointer font-bold"
                    >
                      <option value="${EventStatus.SCHEDULED}" ${currentStatus === EventStatus.SCHEDULED ? 'selected' : ''}>Programado</option>
                      <option value="${EventStatus.ON_SALE}" ${currentStatus === EventStatus.ON_SALE ? 'selected' : ''}>A la venta</option>
                      <option value="${EventStatus.LIVE}" ${currentStatus === EventStatus.LIVE ? 'selected' : ''}>En vivo</option>
                      <option value="${EventStatus.SOLD_OUT}" ${currentStatus === EventStatus.SOLD_OUT ? 'selected' : ''}>Agotado</option>
                      <option value="${EventStatus.FINISHED}" ${currentStatus === EventStatus.FINISHED ? 'selected' : ''}>Finalizado</option>
                      <option value="${EventStatus.CANCELED}" ${currentStatus === EventStatus.CANCELED ? 'selected' : ''}>Cancelado</option>
                    </select>
                  </div>
                </div>

                <div class="mt-4 flex items-center gap-2">
                  <input type="checkbox" id="editor-input-featured" ${currentFeatured ? 'checked' : ''} class="w-4 h-4 rounded border-zinc-800 text-violet-600 focus:ring-violet-500 bg-zinc-900" />
                  <label for="editor-input-featured" class="text-xs font-bold text-zinc-300 cursor-pointer">Destacar evento en banner principal</label>
                </div>
              </div>

              <div class="pt-4 border-t border-zinc-900">
                <h3 class="text-xs font-black uppercase tracking-widest text-violet-400 mb-4 flex items-center gap-2">
                  ${renderIcon(Upload, 'w-3.5 h-3.5')}
                  Imagen del Evento
                </h3>

                <div class="space-y-3">
                  <input 
                    type="url" 
                    id="editor-input-image-url" 
                    value="${this.selectedCoverUrl}"
                    placeholder="https://..." 
                    class="w-full bg-zinc-900/90 border border-zinc-800 rounded-xl px-4 py-2.5 text-white text-xs focus:outline-none focus:border-violet-600"
                  />

                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    ${PRESET_IMAGES.map((preset) => `
                      <img 
                        src="${preset}" 
                        alt="Preset" 
                        class="w-full h-16 object-cover rounded-lg border-2 cursor-pointer transition-all ${preset === this.selectedCoverUrl ? 'border-violet-500 scale-105' : 'border-zinc-800 hover:border-zinc-600'}"
                        data-preset-url="${preset}"
                      />
                    `).join('')}
                  </div>
                </div>
              </div>

              <div class="pt-6 border-t border-zinc-900 flex items-center justify-end gap-4">
                <button 
                  type="button" 
                  id="btn-editor-cancel"
                  class="px-5 py-3 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-black uppercase tracking-wider rounded-xl border border-zinc-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button 
                  type="submit" 
                  id="btn-editor-submit"
                  ${this.isSaving ? 'disabled' : ''}
                  class="px-7 py-3 bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider rounded-xl shadow-[0_0_20px_rgba(139,92,246,0.4)] transition-all cursor-pointer flex items-center gap-2"
                >
                  ${this.isSaving ? '<span class="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>' : renderIcon(CheckCircle2, 'w-4 h-4')}
                  <span>${isEdit ? 'Guardar Cambios' : 'Publicar Evento'}</span>
                </button>
              </div>

            </form>
          </div>

          <div class="lg:col-span-5 sticky top-24 space-y-4">
            <div class="flex items-center justify-between px-1">
              <span class="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-violet-500 animate-pulse"></span>
                Vista Previa en Vivo
              </span>
            </div>

            <div class="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden shadow-2xl">
              <div class="relative aspect-[16/10] overflow-hidden bg-zinc-900">
                <img 
                  id="preview-card-image"
                  src="${this.selectedCoverUrl}" 
                  alt="Preview" 
                  class="w-full h-full object-cover object-center"
                />
                <div class="absolute top-3 left-3 flex items-center gap-2">
                  <span id="preview-card-status" class="px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-violet-950 text-violet-400 border border-violet-800">
                    ${currentStatus}
                  </span>
                  <span id="preview-card-code" class="px-2.5 py-1 rounded-md text-[10px] font-mono font-bold bg-black/70 text-zinc-300 border border-zinc-800">
                    ${currentCode}
                  </span>
                </div>
                <div class="absolute bottom-3 left-4 right-4">
                  <h4 id="preview-card-name" class="text-xl font-black text-white uppercase tracking-tight drop-shadow-md">
                    ${currentName || 'Título del Evento'}
                  </h4>
                  <p id="preview-card-artist" class="text-xs font-bold text-violet-400 tracking-wider">
                    ${currentArtist || 'Artista por confirmar'}
                  </p>
                </div>
              </div>

              <div class="p-5 space-y-4 text-xs">
                <div class="space-y-2 text-zinc-400">
                  <div class="flex items-center gap-2">
                    ${renderIcon(MapPin, 'w-3.5 h-3.5 text-violet-500 shrink-0')}
                    <span id="preview-card-location" class="truncate font-medium text-zinc-200">
                      ${currentVenue || 'Recinto'} • ${this.cities.find((c) => c.id === this.selectedCityId)?.name || 'Ciudad'}
                    </span>
                  </div>

                  <div class="flex items-center gap-2">
                    ${renderIcon(Calendar, 'w-3.5 h-3.5 text-zinc-500 shrink-0')}
                    <span id="preview-card-date" class="font-medium text-zinc-300">
                      ${currentDate} • ${currentTime}
                    </span>
                  </div>
                </div>

                <div class="pt-3 border-t border-zinc-900 flex items-center justify-between">
                  <div>
                    <span class="text-[10px] text-zinc-500 uppercase font-black block">Entrada General</span>
                    <span id="preview-card-price" class="text-lg font-black text-emerald-400">
                      $${Number(currentPrice).toLocaleString('es-CL')}
                    </span>
                  </div>

                  <div class="text-right">
                    <span class="text-[10px] text-zinc-500 uppercase font-black block">Capacidad</span>
                    <span id="preview-card-capacity" class="text-xs font-bold text-zinc-300 font-mono">
                      ${currentCapacity} pases
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.attachEventListeners();
  }

  private attachEventListeners(): void {
    this.container.querySelector('#btn-editor-back')?.addEventListener('click', () => this.onNavigateBack());
    this.container.querySelector('#btn-editor-cancel')?.addEventListener('click', () => this.onNavigateBack());

    const nameInput = this.container.querySelector<HTMLInputElement>('#editor-input-name');
    const artistInput = this.container.querySelector<HTMLInputElement>('#editor-input-artist');
    const codeInput = this.container.querySelector<HTMLInputElement>('#editor-input-code');
    const venueInput = this.container.querySelector<HTMLInputElement>('#editor-input-venue');
    const priceInput = this.container.querySelector<HTMLInputElement>('#editor-input-price');
    const capInput = this.container.querySelector<HTMLInputElement>('#editor-input-capacity');
    const urlInput = this.container.querySelector<HTMLInputElement>('#editor-input-image-url');

    nameInput?.addEventListener('input', () => {
      const el = this.container.querySelector('#preview-card-name');
      if (el) el.textContent = nameInput.value.trim() || 'Título del Evento';
    });

    artistInput?.addEventListener('input', () => {
      const el = this.container.querySelector('#preview-card-artist');
      if (el) el.textContent = artistInput.value.trim() || 'Artista';
    });

    codeInput?.addEventListener('input', () => {
      const el = this.container.querySelector('#preview-card-code');
      if (el) el.textContent = codeInput.value.trim().toUpperCase() || 'TCK-000';
    });

    venueInput?.addEventListener('input', () => {
      const el = this.container.querySelector('#preview-card-location');
      const cityName = this.cities.find((c) => c.id === this.selectedCityId)?.name || '';
      if (el) el.textContent = `${venueInput.value.trim() || 'Recinto'} • ${cityName}`;
    });

    priceInput?.addEventListener('input', () => {
      const el = this.container.querySelector('#preview-card-price');
      if (el) el.textContent = `$${Number(priceInput.value || 0).toLocaleString('es-CL')}`;
    });

    capInput?.addEventListener('input', () => {
      const el = this.container.querySelector('#preview-card-capacity');
      if (el) el.textContent = `${capInput.value || 0} pases`;
    });

    urlInput?.addEventListener('input', () => {
      this.selectedCoverUrl = urlInput.value.trim();
      const img = this.container.querySelector<HTMLImageElement>('#preview-card-image');
      if (img) img.src = this.selectedCoverUrl;
    });

    this.container.querySelectorAll('[data-preset-url]').forEach((presetImg) => {
      presetImg.addEventListener('click', () => {
        const url = presetImg.getAttribute('data-preset-url') || '';
        this.selectedCoverUrl = url;
        if (urlInput) urlInput.value = url;
        const img = this.container.querySelector<HTMLImageElement>('#preview-card-image');
        if (img) img.src = url;
      });
    });

    const form = this.container.querySelector<HTMLFormElement>('#form-event-editor');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      this.isSaving = true;
      this.errorMessage = null;

      const name = (this.container.querySelector('#editor-input-name') as HTMLInputElement).value.trim();
      const artist = (this.container.querySelector('#editor-input-artist') as HTMLInputElement).value.trim();
      const code = (this.container.querySelector('#editor-input-code') as HTMLInputElement).value.trim().toUpperCase();
      const venue = (this.container.querySelector('#editor-input-venue') as HTMLInputElement).value.trim();
      const eventDate = (this.container.querySelector('#editor-input-date') as HTMLInputElement).value;
      const eventTime = (this.container.querySelector('#editor-input-time') as HTMLInputElement).value.trim();
      const price = parseInt((this.container.querySelector('#editor-input-price') as HTMLInputElement).value, 10);
      const capacity = parseInt((this.container.querySelector('#editor-input-capacity') as HTMLInputElement).value, 10);
      const status = (this.container.querySelector('#editor-select-status') as HTMLSelectElement).value as EventStatus;
      const cityId = parseInt((this.container.querySelector('#editor-select-city') as HTMLSelectElement).value, 10);
      const featured = (this.container.querySelector('#editor-input-featured') as HTMLInputElement).checked;

      try {
        const payload = {
          name,
          artist,
          code,
          venue,
          eventDate,
          eventTime,
          price,
          capacity,
          status,
          cityId,
          featured,
          imageUrl: this.selectedCoverUrl,
        };

        if (this.editingEvent) {
          await EventService.updateEvent(this.editingEvent.id, payload);
        } else {
          await EventService.createEvent(payload);
        }

        this.onNavigateBack();
      } catch (err: any) {
        console.error('[Ticketera-Admin] Error al guardar el evento:', err);
        this.errorMessage = err.message || 'Error al guardar el evento.';
        this.isSaving = false;
        this.renderForm();
      }
    });
  }
}

