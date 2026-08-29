import type { Event } from '../models';
import type { City } from '../models';
import { createEventCardElement } from '../components/EventCard';
import { createAdminPanelElement } from '../components/AdminPanel';
import type { CityOption } from '../services/event.service';

export class AdminBoardView {
  private adminContainer: HTMLElement | null;
  private gridContainer: HTMLElement | null;
  private statusContainer: HTMLElement | null;
  private adminPanel: HTMLElement | null = null;
  private onEditRequested: ((event: Event) => void) | null = null;
  private currentEvents: Event[] = [];

  constructor() {
    this.adminContainer = document.getElementById('contenedor-admin');
    this.gridContainer = document.getElementById('contenedor-grid-admin');
    this.statusContainer = document.getElementById('admin-status');

    if (this.gridContainer !== null) {
      this.gridContainer.addEventListener('click', this.handleGridClick);
    }
  }

  setOnEdit(onEdit: (event: Event) => void): void {
    this.onEditRequested = onEdit;
  }

  showLoading(): void {
    if (this.statusContainer !== null) {
      this.statusContainer.textContent = 'Cargando eventos...';
    }
  }

  showMessage(message: string): void {
    if (this.statusContainer !== null) {
      this.statusContainer.textContent = message;
    }
  }

  renderEvents(events: Event[]): void {
    this.currentEvents = events;
    if (this.gridContainer === null) {
      return;
    }
    if (this.statusContainer !== null) {
      this.statusContainer.textContent = '';
    }
    if (events.length === 0) {
      this.gridContainer.replaceChildren();
      if (this.statusContainer !== null) {
        this.statusContainer.textContent = 'No hay eventos registrados.';
      }
      return;
    }
    const fragment = document.createDocumentFragment();
    events.forEach((event) => {
      try {
        fragment.appendChild(createEventCardElement(event, { adminMode: true }));
      } catch (cardError) {
        console.error(
          `[Ticketera-Admin] Falló el renderizado del evento ID ${event.id}:`,
          cardError,
        );
      }
    });
    this.gridContainer.replaceChildren(fragment);
  }

  openAdminEditor(event: Event): void {
    if (this.adminPanel !== null) {
      this.adminPanel.dispatchEvent(new CustomEvent('admin:edit', { detail: event }));
    }
  }

  renderAdminPanel(
    cities: CityOption[],
    onSaved: (event: Event) => void,
    onCitySaved?: (city: City) => void,
    onCityDeleted?: (cityId: number) => void,
  ): void {
    if (this.adminContainer === null) {
      return;
    }
    try {
      const panel = createAdminPanelElement({
        cities,
        onEventSaved: onSaved,
        onCitySaved: onCitySaved ?? (() => {}),
        onCityDeleted: onCityDeleted ?? (() => {}),
      });
      this.adminContainer.replaceChildren(panel);
      this.adminPanel = panel;
    } catch (adminError) {
      console.error('[Ticketera-Admin] Error al renderizar el panel admin:', adminError);
      this.adminContainer.replaceChildren();
      this.adminPanel = null;
    }
  }

  private handleGridClick = (e: PointerEvent): void => {
    const target = e.target as HTMLElement | null;
    if (target === null) return;

    const editButton = target.closest('[data-action="editar"]');
    if (editButton === null) return;

    const card = target.closest('[data-id]') as HTMLElement | null;
    const eventId = card?.getAttribute('data-id') ?? null;
    if (eventId === null) return;

    if (this.onEditRequested === null) return;

    const eventToEdit = this.currentEvents.find((event) => String(event.id) === eventId);
    if (eventToEdit !== undefined) {
      this.onEditRequested(eventToEdit);
    }
  };
}