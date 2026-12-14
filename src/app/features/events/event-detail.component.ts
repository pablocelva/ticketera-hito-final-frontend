import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  ArrowLeft,
  Calendar,
  Clock,
  LucideAngularModule,
  MapPin,
  ShoppingBag,
  Users,
} from 'lucide-angular';
import { EventStatus, type Event } from '../../core/models';
import { EventService } from '../../core/services/event.service';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/toast.service';
import { EVENT_STATUS_LABELS } from '../../shared/utils/event-filter.utils';
import { PricePipe } from '../../shared/pipes/price.pipe';
import { EventDatePipe } from '../../shared/pipes/event-date.pipe';
import { StateViewComponent } from '../../shared/components/state-views/state-views.component';

@Component({
  selector: 'app-event-detail',
  imports: [RouterLink, LucideAngularModule, PricePipe, EventDatePipe, StateViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="animate-fade-up space-y-6 pb-10" aria-label="Detalle del evento">
      <a
        routerLink="/"
        class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 transition-colors"
      >
        <lucide-icon [img]="BackIcon" class="w-4 h-4" aria-hidden="true" />
        <span>Volver a la cartelera</span>
      </a>

      @if (loading()) {
        <div class="h-80 rounded-2xl bg-zinc-950 border border-zinc-800 animate-pulse" role="status">
          <span class="sr-only">Cargando evento...</span>
        </div>
      } @else if (error(); as errMsg) {
        <app-state-view
          kind="error"
          title="Evento no encontrado"
          [message]="errMsg"
        />
      } @else if (event(); as ev) {
        <article class="rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12">
          <div class="lg:col-span-5 relative min-h-64 bg-zinc-900">
            <img
              [src]="ev.imageUrl || '/images/placeholder.svg'"
              [alt]="ev.name"
              fetchpriority="high"
              class="w-full h-full object-cover absolute inset-0"
            />
            <span class="absolute top-4 left-4 px-3 py-1 rounded text-[11px] font-black uppercase tracking-wider bg-zinc-950/90 border border-zinc-700 text-zinc-200">
              {{ statusLabels[ev.status] }}
            </span>
          </div>

          <div class="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-6">
            <div class="space-y-4">
              <div>
                <p class="text-xs font-extrabold uppercase tracking-widest text-fuchsia-400">
                  {{ ev.artist }}
                </p>
                <h2 class="text-2xl md:text-3xl font-black uppercase tracking-tight text-white mt-1">
                  {{ ev.name }}
                </h2>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-zinc-300 pt-2">
                <p class="flex items-center gap-2">
                  <lucide-icon [img]="CalendarIcon" class="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
                  <span>{{ ev.eventDate | eventDate }}</span>
                </p>
                <p class="flex items-center gap-2">
                  <lucide-icon [img]="ClockIcon" class="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
                  <span>{{ ev.eventTime }}</span>
                </p>
                <p class="flex items-center gap-2">
                  <lucide-icon [img]="MapPinIcon" class="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
                  <span>{{ ev.venue }} · {{ ev.cityName }}</span>
                </p>
                <p class="flex items-center gap-2">
                  <lucide-icon [img]="UsersIcon" class="w-4 h-4 text-violet-400 shrink-0" aria-hidden="true" />
                  <span>{{ availableTickets() }} / {{ ev.capacity }} entradas disponibles</span>
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-zinc-800">
              <div>
                <span class="block text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                  Precio por entrada
                </span>
                <span class="text-2xl font-black text-white">{{ ev.price | clpPrice }}</span>
              </div>

              <button
                type="button"
                [disabled]="!canBook()"
                (click)="onAddToCart(ev)"
                class="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-black uppercase tracking-wider border border-violet-500 disabled:border-zinc-700 shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                <lucide-icon [img]="BagIcon" class="w-4 h-4" aria-hidden="true" />
                <span>{{ canBook() ? 'Agregar al carrito' : 'No disponible' }}</span>
              </button>
            </div>
          </div>
        </article>
      }
    </section>
  `,
})
export class EventDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly eventService = inject(EventService);
  private readonly cartService = inject(CartService);
  private readonly toastService = inject(ToastService);

  protected readonly event = signal<Event | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  protected readonly statusLabels = EVENT_STATUS_LABELS;
  protected readonly BackIcon = ArrowLeft;
  protected readonly CalendarIcon = Calendar;
  protected readonly ClockIcon = Clock;
  protected readonly MapPinIcon = MapPin;
  protected readonly UsersIcon = Users;
  protected readonly BagIcon = ShoppingBag;

  protected readonly availableTickets = computed(() => {
    const ev = this.event();
    return ev ? Math.max(0, ev.capacity - ev.ticketsSold) : 0;
  });

  protected readonly canBook = computed(() => {
    const ev = this.event();
    return Boolean(ev && ev.status === EventStatus.ON_SALE && this.availableTickets() > 0);
  });

  ngOnInit(): void {
    const idParam = Number(this.route.snapshot.paramMap.get('id'));
    if (!Number.isInteger(idParam) || idParam <= 0) {
      this.error.set('El identificador del evento no es válido.');
      this.loading.set(false);
      return;
    }

    this.eventService.getEventById(idParam).subscribe({
      next: (ev) => {
        this.event.set(ev);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No pudimos encontrar el evento solicitado.');
        this.loading.set(false);
      },
    });
  }

  protected onAddToCart(ev: Event): void {
    this.cartService.addEvent(ev, 1);
    this.toastService.success(`"${ev.name}" agregado al carrito.`);
  }
}
