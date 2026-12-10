import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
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
      @if (!loading() && !error() && featuredEvent(); as featured) {
        <app-featured-banner [event]="featured" (reserve)="onSelectEvent($event)" />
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
            Cargando...
          } @else {
            {{ filteredEvents().length }} {{ filteredEvents().length === 1 ? 'fecha' : 'fechas' }}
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
          @for (ev of filteredEvents(); track ev.id) {
            <app-event-card [event]="ev" (reserve)="onSelectEvent($event)" />
          }
        </div>
      }

      @if (selectedEvent(); as ev) {
        <div class="mt-8">
          <app-booking-form
            [event]="ev"
            (cancelled)="selectedEvent.set(null)"
            (booked)="loadEvents()"
          />
        </div>
      }
    </div>
  `,
})
export class EventBoardComponent implements OnInit {
  private readonly eventService = inject(EventService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly events = signal<Event[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly filter = signal<EventFilter>({ ...EMPTY_EVENT_FILTER });
  protected readonly selectedEvent = signal<Event | null>(null);

  protected readonly availableCities = computed(() => getAvailableCities(this.events()));
  protected readonly availableStatuses = computed(() => getAvailableStatuses(this.events()));
  protected readonly filteredEvents = computed(() => applyEventFilter(this.events(), this.filter()));
  protected readonly featuredEvent = computed(() =>
    this.eventService.getFeaturedEvent(this.events()),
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

  protected loadEvents(): void {
    this.loading.set(true);
    this.error.set(null);

    this.eventService.getAllEvents().subscribe({
      next: (data) => {
        this.events.set(data);
        this.loading.set(false);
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
  }
}
