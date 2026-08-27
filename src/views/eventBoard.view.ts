import type { Event, EventStatus } from '../models';
import { EventService } from '../services/event.service';
import { createEventCardElement } from '../components/EventCard';
import { createFeaturedBannerElement } from '../components/FeaturedBanner/FeaturedBanner';
import {
  createBannerSkeletonElement,
  createGridSkeletonElement,
} from '../components/LoadingSkeleton/LoadingSkeleton';
import {
  createErrorStateElement,
  createEmptyStateElement,
} from '../components/StateViews/StateViews';
import { createBookingFormElement } from '../components/BookingForm';
import {
  createEventToolbarElement,
  updateEventToolbarElement,
} from '../components/EventToolbar';
import type { EventFilter } from '../utils/event.filter.utils';

const BANNER_ROTATION_MS = 6000;

export class EventBoardView {
  private bannerContainer: HTMLElement | null;
  private carteleraContainer: HTMLElement | null;
  private contadorContainer: HTMLElement | null;
  private bookingContainer: HTMLElement | null;
  private filterContainer: HTMLElement | null;
  private bannerTimer: ReturnType<typeof setInterval> | null = null;
  private bannerHovering = false;

  constructor() {
    this.bannerContainer = document.getElementById('contenedor-banner');
    this.carteleraContainer = document.getElementById('contenedor-cartelera');
    this.contadorContainer = document.getElementById('contador-fechas');
    this.bookingContainer = document.getElementById('contenedor-reserva');
    this.filterContainer = document.getElementById('contenedor-filtros');
    
    if (this.bannerContainer !== null) {
      this.bannerContainer.addEventListener('mouseenter', () => {
        this.bannerHovering = true;
      });
      this.bannerContainer.addEventListener('mouseleave', () => {
        this.bannerHovering = false;
      });
    }
  }

  showLoading(): void {
    this.stopBannerRotation();
    if (this.contadorContainer !== null) {
      this.contadorContainer.innerHTML =
        '<span class="text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">Cargando fechas...</span>';
    }
    if (this.filterContainer !== null) {
      this.filterContainer.replaceChildren();
    }
    if (this.bannerContainer !== null) {
      this.bannerContainer.replaceChildren(createBannerSkeletonElement());
    }
    if (this.carteleraContainer !== null) {
      this.carteleraContainer.replaceChildren(createGridSkeletonElement(6));
    }
    if (this.bookingContainer !== null) {
      this.bookingContainer.replaceChildren();
    }
  }

  renderFilterBar(
    cities: string[],
    statuses: EventStatus[],
    filter: EventFilter,
    onChange: (filter: EventFilter) => void,
  ): void {
    if (this.filterContainer === null) return;
    const toolbar = this.filterContainer.firstElementChild as HTMLElement | null;
    if (toolbar === null) {
      this.filterContainer.replaceChildren(
        createEventToolbarElement({ cities, statuses, filter, onChange }),
      );
    } else {
      updateEventToolbarElement(toolbar, filter);
    }
  }

  renderBookingForm(selectedEvent?: Event): void {
    if (this.bookingContainer === null) return;
    try {
      const formElement = createBookingFormElement(selectedEvent);
      this.bookingContainer.replaceChildren(formElement);
    } catch (bookingError) {
      console.error('[Ticketera] Error al renderizar el formulario de reserva:', bookingError);
      this.bookingContainer.replaceChildren();
    }
  }

  private stopBannerRotation(): void {
    if (this.bannerTimer !== null) {
      clearInterval(this.bannerTimer);
      this.bannerTimer = null;
    }
  }

  private prefersReducedMotion(): boolean {
    const mql =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    return mql?.matches ?? false;
  }

  private renderBanner(slides: Event[]): void {
    this.stopBannerRotation();
    const container = this.bannerContainer;
    if (container === null || slides.length === 0) {
      container?.replaceChildren();
      return;
    }

    let index = 0;
    const showSlide = (): void => {
      const slide = slides[index];
      try {
        container.replaceChildren(createFeaturedBannerElement(slide));
      } catch (bannerError) {
        console.error('[Ticketera] Error al renderizar banner destacado:', bannerError);
        container.replaceChildren();
      }
    };
    showSlide();

    if (slides.length > 1 && !this.prefersReducedMotion()) {
      this.bannerTimer = setInterval(() => {
        if (!this.bannerHovering) {
          index = (index + 1) % slides.length;
          showSlide();
        }
      }, BANNER_ROTATION_MS);
    }
  }

  renderEvents(events: Event[]): void {
    if (this.carteleraContainer === null) {
      console.error('[Ticketera] Error crítico: No se encontró "#contenedor-cartelera" en el DOM.');
      return;
    }

    if (this.contadorContainer !== null) {
      const count = events.length;
      const label = count === 1 ? 'Evento en cartelera' : 'Eventos en cartelera';
      this.contadorContainer.innerHTML = `<span>${count} ${label}</span>`;
    }

    const featuredEvent = EventService.getFeaturedEvent(events);
    const featuredList = EventService.getFeaturedEvents(events);
    const bannerSlides =
      featuredList.length > 0 ? featuredList : events.length > 0 ? [events[0]] : [];

    this.renderBanner(bannerSlides);

    if (events.length === 0) {
      this.carteleraContainer.replaceChildren(createEmptyStateElement());
    } else {
      const fragment = document.createDocumentFragment();
      events.forEach((event, index) => {
        try {
          const card = createEventCardElement(event);
          card.classList.add('animate-fade-up');
          card.style.animationDelay = `${index * 70}ms`;
          fragment.appendChild(card);
        } catch (cardError) {
          console.error(`[Ticketera] Falló el renderizado del evento ID ${event.id}:`, cardError);
        }
      });
      this.carteleraContainer.replaceChildren(fragment);
    }

    this.renderBookingForm(featuredEvent ?? undefined);
    this.setupBookingListeners(events, featuredEvent);
  }

  private setupBookingListeners(
    events: Event[],
    featuredEvent: Event | null,
  ): void {
    const handleTicketClick = (e: PointerEvent): void => {
      const target = e.target as HTMLElement | null;
      if (target === null) return;

      const button = target.closest('button');
      if (button !== null && button.disabled) return;

      const card = target.closest('[data-id]') as HTMLElement | null;
      const eventId = card?.getAttribute('data-id');
      let selectedEvent: Event | undefined;

      if (eventId) {
        selectedEvent = events.find((event) => String(event.id) === eventId);
      } else if (
        this.bannerContainer !== null &&
        this.bannerContainer.contains(target) &&
        featuredEvent !== null
      ) {
        selectedEvent = featuredEvent;
      }

      if (selectedEvent !== undefined) {
        this.renderBookingForm(selectedEvent);
        this.bookingContainer?.scrollIntoView({ behavior: 'smooth' });
      }
    };

    // c8 ignore next 2 -- carteleraContainer siempre es no-null aquí (renderEvents retorna antes si no existe)
    if (this.carteleraContainer !== null) {
      this.carteleraContainer.addEventListener('click', handleTicketClick);
    }
    if (this.bannerContainer !== null) {
      this.bannerContainer.addEventListener('click', handleTicketClick);
    }
  }

  showEmpty(): void {
    this.stopBannerRotation();
    if (this.contadorContainer !== null) {
      this.contadorContainer.innerHTML = '<span>0 Eventos en cartelera</span>';
    }
    if (this.filterContainer !== null) {
      this.filterContainer.replaceChildren();
    }
    if (this.bannerContainer !== null) {
      this.bannerContainer.replaceChildren();
    }
    if (this.carteleraContainer !== null) {
      this.carteleraContainer.replaceChildren(createEmptyStateElement());
    }
    if (this.bookingContainer !== null) {
      this.bookingContainer.replaceChildren();
    }
  }

  showError(message: string, onRetry?: () => void): void {
    this.stopBannerRotation();
    if (this.contadorContainer !== null) {
      this.contadorContainer.innerHTML = '<span>0 Eventos en cartelera</span>';
    }
    if (this.filterContainer !== null) {
      this.filterContainer.replaceChildren();
    }
    if (this.bannerContainer !== null) {
      this.bannerContainer.replaceChildren();
    }
    if (this.carteleraContainer !== null) {
      this.carteleraContainer.replaceChildren(createErrorStateElement(message, onRetry));
    }
    if (this.bookingContainer !== null) {
      this.bookingContainer.replaceChildren();
    }
  }
}