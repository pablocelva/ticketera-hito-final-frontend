import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Calendar, Clock, LucideAngularModule, MapPin, Ticket } from 'lucide-angular';
import { EventStatus, type Event } from '../../../core/models';
import { buildEventSlug, EVENT_STATUS_LABELS } from '../../../shared/utils/event-filter.utils';
import { PricePipe } from '../../../shared/pipes/price.pipe';
import { EventDatePipe } from '../../../shared/pipes/event-date.pipe';

@Component({
  selector: 'app-event-card',
  imports: [RouterLink, LucideAngularModule, PricePipe, EventDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article
      class="animate-fade-up h-full flex flex-col rounded-xl bg-zinc-950/90 border border-zinc-800 hover:border-violet-600/60 overflow-hidden transition-all duration-200 shadow-lg"
    >
      <a
        [routerLink]="['/events', eventSlug()]"
        [attr.aria-label]="'Ver detalles de ' + event().name"
        class="relative h-44 bg-zinc-900 overflow-hidden block group"
      >
        <img
          [src]="event().imageUrl || '/images/placeholder.svg'"
          [alt]="event().name"
          loading="lazy"
          class="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
        />
        <span
          class="absolute top-3 left-3 px-2.5 py-1 rounded text-[10px] font-black uppercase tracking-wider border"
          [class]="statusBadgeClass()"
        >
          {{ statusLabel() }}
        </span>
      </a>

      <div class="p-4 flex-1 flex flex-col justify-between gap-4">
        <div class="space-y-2">
          <p class="text-[11px] font-extrabold uppercase tracking-widest text-fuchsia-400">
            {{ event().artist }}
          </p>
          <h3 class="text-base font-black uppercase tracking-tight text-white leading-snug">
            <a [routerLink]="['/events', eventSlug()]" class="hover:text-violet-400 transition-colors">
              {{ event().name }}
            </a>
          </h3>

          <div class="space-y-1 text-xs text-zinc-400 pt-1">
            <p class="flex items-center gap-1.5">
              <lucide-icon [img]="CalendarIcon" class="w-3.5 h-3.5 text-violet-400 shrink-0" aria-hidden="true" />
              <span>{{ event().eventDate | eventDate }}</span>
            </p>
            <p class="flex items-center gap-1.5">
              <lucide-icon [img]="ClockIcon" class="w-3.5 h-3.5 text-violet-400 shrink-0" aria-hidden="true" />
              <span>{{ event().eventTime }}</span>
            </p>
            <p class="flex items-center gap-1.5">
              <lucide-icon [img]="MapPinIcon" class="w-3.5 h-3.5 text-violet-400 shrink-0" aria-hidden="true" />
              <span>{{ event().venue }} · {{ event().cityName }}</span>
            </p>
          </div>
        </div>

        <div class="space-y-3 pt-3 border-t border-zinc-800/80">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="text-lg font-black text-white">{{ event().price | clpPrice }}</span>
            <div class="flex items-center gap-2">
              <a
                [routerLink]="['/events', eventSlug()]"
                class="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold uppercase tracking-wider transition-colors"
              >
                Ver detalles
              </a>
              <button
                type="button"
                [disabled]="!canBook()"
                (click)="reserve.emit(event())"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-black uppercase tracking-wider transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <lucide-icon [img]="TicketIcon" class="w-3.5 h-3.5" aria-hidden="true" />
                <span>{{ reserveButtonLabel() }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  `,
})
export class EventCardComponent {
  readonly event = input.required<Event>();
  readonly reserve = output<Event>();

  protected readonly CalendarIcon = Calendar;
  protected readonly ClockIcon = Clock;
  protected readonly MapPinIcon = MapPin;
  protected readonly TicketIcon = Ticket;

  protected readonly eventSlug = computed(
    () => this.event().slug || buildEventSlug(this.event()),
  );

  protected readonly availableTickets = computed(() =>
    Math.max(0, this.event().capacity - this.event().ticketsSold),
  );

  protected readonly canBook = computed(
    () => this.event().status === EventStatus.ON_SALE && this.availableTickets() > 0,
  );

  protected readonly statusLabel = computed(() => EVENT_STATUS_LABELS[this.event().status]);

  protected readonly reserveButtonLabel = computed(() => {
    if (this.canBook()) return 'Reservar';
    if (this.availableTickets() === 0 || this.event().status === EventStatus.SOLD_OUT) {
      return 'Agotado';
    }
    return EVENT_STATUS_LABELS[this.event().status];
  });

  protected readonly statusBadgeClass = computed(() => {
    switch (this.event().status) {
      case EventStatus.ON_SALE:
        return 'bg-emerald-950/90 border-emerald-700/80 text-emerald-300';
      case EventStatus.SOLD_OUT:
      case EventStatus.CANCELED:
        return 'bg-red-950/90 border-red-800/80 text-red-300';
      default:
        return 'bg-zinc-900/90 border-zinc-700 text-zinc-300';
    }
  });
}
