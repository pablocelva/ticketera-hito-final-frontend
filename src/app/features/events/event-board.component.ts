import {
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EventStatus, type Event } from '../../core/models';
import { EventService } from '../../core/services/event.service';
import {
  applyEventFilter,
  EMPTY_EVENT_FILTER,
  getAvailableCities,
  getAvailableStatuses,
  type EventFilter,
  type SortCriterion,
} from '../../shared/utils/event-filter.utils';
import { FeaturedBannerComponent } from './components/featured-banner.component';
import { EventToolbarComponent } from './components/event-toolbar.component';
import { EventCardComponent } from './components/event-card.component';
import { BookingFormComponent } from './components/booking-form.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton/loading-skeleton.component';
import { StateViewComponent } from '../../shared/components/state-views/state-views.component';

const BANNER_ROTATION_MS = 6000;

@Component({
  selector: 'app-event-board',
  imports: [
    FeaturedBannerComponent,
    EventToolbarComponent,
    EventCardComponent,
    BookingFormComponent,
    LoadingSkeletonComponent,
    StateViewComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6">
      @if (!loading() && !error() && activeBannerEvent(); as featured) {
        <div (mouseenter)="bannerHovering = true" (mouseleave)="bannerHovering = false">
          <app-featured-banner [event]="featured" (reserve)="onSelectEvent($event)" />
        </div>
      }

      <app-event-toolbar
        [filter]="filter()"
        [cities]="availableCities()"
        [statuses]="availableStatuses()"
        (filterChange)="onFilterChange($event)"
      />

      <div class="animate-fade-up flex items-center justify-between mb-4 pt-2">
        <h2 class="text-lg md:text-xl font-black uppercase tracking-wider text-white flex items-center gap-2">
          <span class="w-2 h-5 bg-violet-500 rounded-xs inline-block"></span>
          <span>Cartelera de Eventos</span>
        </h2>
        <span
          aria-live="polite"
          class="text-[11px] font-extrabold uppercase tracking-wider text-zinc-300 bg-zinc-900 px-3 py-1 rounded border border-zinc-800"
        >
          @if (loading()) {
            Cargando fechas...
          } @else {
            {{ filteredEvents().length }}
            {{ filteredEvents().length === 1 ? 'Evento en cartelera' : 'Eventos en cartelera' }}
          }
        </span>
      </div>

      @if (loading()) {
        <app-loading-skeleton [count]="6" />
      } @else if (error(); as errMsg) {
        <app-state-view
          kind="error"
          title="No pudimos cargar los eventos"
          [message]="errMsg"
          actionLabel="Reintentar"
          (action)="loadEvents()"
        />
      } @else if (filteredEvents().length === 0) {
        <app-state-view
          kind="empty"
          title="Sin resultados"
          message="No encontramos eventos que coincidan con los filtros seleccionados."
          actionLabel="Limpiar filtros"
          (action)="onResetFilters()"
        />
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          @for (ev of filteredEvents(); track ev.id; let idx = $index) {
            <div [style.animation-delay.ms]="idx * 70" class="animate-fade-up">
              <app-event-card [event]="ev" (reserve)="onSelectEvent($event)" />
            </div>
          }
        </div>
      }

      @if (!loading() && !error() && events().length > 0) {
        <div #bookingSection class="mt-8">
          <app-booking-form [event]="activeBookingEvent()" (booked)="loadEvents()" />
        </div>
      }
    </div>
  `,
})
export class EventBoardComponent implements OnInit, OnDestroy {
  private readonly eventService = inject(EventService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  private readonly bookingSection = viewChild<ElementRef<HTMLElement>>('bookingSection');

  protected readonly events = signal<Event[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly filter = signal<EventFilter>({ ...EMPTY_EVENT_FILTER });
  protected readonly selectedEvent = signal<Event | null>(null);
  protected readonly bannerIndex = signal(0);

  protected bannerHovering = false;
  private bannerTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly availableCities = computed(() => getAvailableCities(this.events()));
  protected readonly availableStatuses = computed(() => getAvailableStatuses(this.events()));
  protected readonly filteredEvents = computed(() => applyEventFilter(this.events(), this.filter()));

  protected readonly bannerSlides = computed(() => {
    const all = this.events();
    const featured = all.filter((e) => e.featured);
    return featured.length > 0 ? featured : all.length > 0 ? [all[0]] : [];
  });

  protected readonly activeBannerEvent = computed(() => {
    const slides = this.bannerSlides();
    if (slides.length === 0) return null;
    return slides[this.bannerIndex() % slides.length];
  });

  protected readonly activeBookingEvent = computed(
    () => this.selectedEvent() ?? this.eventService.getFeaturedEvent(this.events()),
  );

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    this.filter.set({
      query: qp.get('q') ?? '',
      city: qp.get('city') ?? 'all',
      status: (qp.get('status') as EventStatus | 'all') ?? 'all',
      sort: (qp.get('sort') as SortCriterion) ?? 'date',
    });
    this.loadEvents();
  }

  ngOnDestroy(): void {
    this.stopBannerRotation();
  }

  protected loadEvents(): void {
    this.loading.set(true);
    this.error.set(null);

    this.eventService.getAllEvents().subscribe({
      next: (data) => {
        this.events.set(data);
        this.loading.set(false);
        this.startBannerRotation();
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.error.set(
          err instanceof Error ? err.message : 'Error al conectar con el servidor de eventos.',
        );
      },
    });
  }

  protected onFilterChange(nextFilter: EventFilter): void {
    this.filter.set(nextFilter);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        q: nextFilter.query.trim() || null,
        city: nextFilter.city !== 'all' ? nextFilter.city : null,
        status: nextFilter.status !== 'all' ? nextFilter.status : null,
        sort: nextFilter.sort !== 'date' ? nextFilter.sort : null,
      },
      replaceUrl: true,
    });
  }

  protected onResetFilters(): void {
    this.onFilterChange({ ...EMPTY_EVENT_FILTER });
  }

  protected onSelectEvent(event: Event): void {
    this.selectedEvent.set(event);
    this.bookingSection()?.nativeElement.scrollIntoView({ behavior: 'smooth' });
  }

  private startBannerRotation(): void {
    this.stopBannerRotation();
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (this.bannerSlides().length > 1 && !prefersReduced) {
      this.bannerTimer = setInterval(() => {
        if (!this.bannerHovering) {
          this.bannerIndex.update((i) => (i + 1) % this.bannerSlides().length);
        }
      }, BANNER_ROTATION_MS);
    }
  }

  private stopBannerRotation(): void {
    if (this.bannerTimer !== null) {
      clearInterval(this.bannerTimer);
      this.bannerTimer = null;
    }
  }
}
