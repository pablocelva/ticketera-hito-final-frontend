import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Calendar, LucideAngularModule, MapPin, Sparkles, Ticket } from 'lucide-angular';
import { EventStatus, type Event } from '../../../core/models';
import { buildEventSlug } from '../../../shared/utils/event-filter.utils';
import { PricePipe } from '../../../shared/pipes/price.pipe';
import { EventDatePipe } from '../../../shared/pipes/event-date.pipe';

@Component({
  selector: 'app-featured-banner',
  imports: [RouterLink, LucideAngularModule, PricePipe, EventDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (event(); as ev) {
      <section
        aria-label="Evento destacado"
        class="animate-fade-up relative overflow-hidden rounded-2xl bg-zinc-950 border border-violet-500/30 shadow-[0_0_40px_rgba(139,92,246,0.12)]"
      >
        <div class="grid grid-cols-1 lg:grid-cols-12">
          <div class="lg:col-span-5 relative min-h-56 bg-zinc-900">
            <img
              [src]="ev.imageUrl || '/images/placeholder.svg'"
              [alt]="ev.name"
              fetchpriority="high"
              class="w-full h-full object-cover object-top absolute inset-0"
            />
            <div class="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-zinc-950/90 via-zinc-950/30 to-transparent"></div>
          </div>

          <div class="lg:col-span-7 p-6 md:p-8 flex flex-col justify-between gap-4 relative z-10">
            <div class="space-y-3">
              <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-violet-950/90 border border-violet-700/80 text-violet-300 text-[11px] font-black uppercase tracking-widest">
                <lucide-icon [img]="SparklesIcon" class="w-3.5 h-3.5" aria-hidden="true" />
                <span>Evento Destacado</span>
              </div>

              <div>
                <p class="text-xs font-bold uppercase tracking-widest text-fuchsia-400">{{ ev.artist }}</p>
                <h2 class="text-2xl md:text-3xl font-black uppercase tracking-tight text-white mt-0.5">
                  {{ ev.name }}
                </h2>
              </div>

              <div class="flex flex-wrap gap-4 text-xs text-zinc-300">
                <span class="inline-flex items-center gap-1.5">
                  <lucide-icon [img]="CalendarIcon" class="w-4 h-4 text-violet-400" aria-hidden="true" />
                  {{ ev.eventDate | eventDate }} · {{ ev.eventTime }}
                </span>
                <span class="inline-flex items-center gap-1.5">
                  <lucide-icon [img]="MapPinIcon" class="w-4 h-4 text-violet-400" aria-hidden="true" />
                  {{ ev.venue }}, {{ ev.cityName }}
                </span>
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-zinc-800/80">
              <div>
                <span class="block text-[10px] font-bold uppercase tracking-widest text-zinc-500">Desde</span>
                <span class="text-2xl font-black text-white">{{ ev.price | clpPrice }}</span>
              </div>

              <div class="flex flex-wrap items-center gap-2.5">
                <a
                  [routerLink]="['/events', eventSlug()]"
                  class="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold uppercase tracking-wider transition-colors"
                >
                  Ver detalles
                </a>
                <button
                  type="button"
                  [disabled]="!canBook()"
                  (click)="reserve.emit(ev)"
                  class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-black uppercase tracking-wider border border-violet-500 disabled:border-zinc-700 transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  <lucide-icon [img]="TicketIcon" class="w-4 h-4" aria-hidden="true" />
                  <span>{{ canBook() ? 'Reservar Entradas' : 'No disponible' }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    }
  `,
})
export class FeaturedBannerComponent {
  readonly event = input<Event | null>(null);
  readonly reserve = output<Event>();

  protected readonly SparklesIcon = Sparkles;
  protected readonly CalendarIcon = Calendar;
  protected readonly MapPinIcon = MapPin;
  protected readonly TicketIcon = Ticket;

  protected readonly eventSlug = computed(() => {
    const ev = this.event();
    return ev ? (ev.slug || buildEventSlug(ev)) : '';
  });

  protected readonly canBook = computed(() => {
    const ev = this.event();
    return Boolean(ev && ev.status === EventStatus.ON_SALE && ev.capacity - ev.ticketsSold > 0);
  });
}
