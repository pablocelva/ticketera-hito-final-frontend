import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import {
  ArrowLeft,
  Calendar,
  LucideAngularModule,
  Mail,
  MapPin,
  Printer,
  QrCode,
  ShieldCheck,
  Ticket,
} from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { EventService } from '../../core/services/event.service';
import { EventStatus, type Event, type UserTicket } from '../../core/models';
import { PricePipe } from '../../shared/pipes/price.pipe';
import { EventDatePipe } from '../../shared/pipes/event-date.pipe';

interface EnrichedTicket {
  ticket: UserTicket;
  event: Event | null;
}

@Component({
  selector: 'app-user-profile',
  imports: [RouterLink, RouterLinkActive, LucideAngularModule, PricePipe, EventDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="space-y-6 animate-fade-up pb-12">
      <!-- Header de Perfil -->
      <div class="no-print bg-zinc-950 border border-zinc-800 rounded-2xl p-5 md:p-7 shadow-2xl relative overflow-hidden">
        <div class="absolute top-0 right-0 w-64 h-64 bg-violet-600/10 rounded-full blur-3xl pointer-events-none"></div>

        <div class="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-700 to-zinc-900 border border-violet-500/40 flex items-center justify-center text-2xl font-black text-white shadow-xl shrink-0">
              {{ initials() }}
            </div>
            <div>
              <div class="flex flex-wrap items-center gap-2 mb-1">
                <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-violet-950 text-violet-400 border border-violet-800">
                  <lucide-icon [img]="ShieldCheckIcon" class="w-3 h-3" aria-hidden="true" />
                  Miembro Ticketera
                </span>
                <span class="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-zinc-900 text-zinc-300 border border-zinc-800 font-mono">
                  {{ auth.isAdmin() ? 'Administrador' : 'Cliente Registrado' }}
                </span>
              </div>
              <h2 class="text-xl md:text-2xl font-black uppercase tracking-tight text-white">
                {{ displayName() }}
              </h2>
              <div class="flex flex-wrap items-center gap-3 text-xs text-zinc-400 mt-1">
                <span class="flex items-center gap-1">
                  <lucide-icon [img]="MailIcon" class="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  {{ auth.user()?.email || '' }}
                </span>
                <span class="text-zinc-600">•</span>
                <span class="font-bold text-zinc-300">
                  Pases activos: {{ enrichedTickets().length }}
                </span>
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-3 self-start md:self-auto">
            <a
              routerLink="/"
              class="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 text-xs font-black uppercase tracking-wider rounded-lg border border-zinc-700 transition-all flex items-center gap-1.5"
            >
              <lucide-icon [img]="BackIcon" class="w-4 h-4" aria-hidden="true" />
              <span>Volver a Cartelera</span>
            </a>
          </div>
        </div>
      </div>

      <!-- Título Bóveda -->
      <div class="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-zinc-900 pb-3">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <lucide-icon [img]="TicketIcon" class="w-5 h-5 text-violet-500" aria-hidden="true" />
            <h3 class="text-lg md:text-xl font-black uppercase tracking-tight text-white">
              Bóveda de Entradas Digitales
            </h3>
          </div>
          <p class="text-xs text-zinc-400">
            Tus accesos a shows y eventos independientes en un solo lugar.
          </p>
        </div>
        <div class="text-xs font-extrabold text-zinc-400 bg-zinc-900 px-3 py-1.5 rounded-lg border border-zinc-800 self-start sm:self-auto">
          Entradas totales: <strong class="text-white font-black">{{ enrichedTickets().length }}</strong>
        </div>
      </div>

      <!-- Tabs de navegación por ruta dedicada -->
      <nav aria-label="Filtro de entradas" class="no-print flex items-center gap-2">
        <a
          routerLink="/profile/upcoming"
          routerLinkActive="bg-violet-600 text-white border-violet-500"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-black uppercase tracking-wider text-zinc-300 transition-colors"
        >
          <span>Próximos eventos</span>
          <span class="px-1.5 py-0.5 rounded bg-black/30 text-[10px]">{{ upcomingTickets().length }}</span>
        </a>
        <a
          routerLink="/profile/past"
          routerLinkActive="bg-violet-600 text-white border-violet-500"
          class="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-black uppercase tracking-wider text-zinc-300 transition-colors"
        >
          <span>Eventos pasados</span>
          <span class="px-1.5 py-0.5 rounded bg-black/30 text-[10px]">{{ pastTickets().length }}</span>
        </a>
      </nav>

      @if (loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4" role="status" aria-label="Cargando entradas">
          <div class="h-56 bg-zinc-950 border border-zinc-800 rounded-xl animate-pulse"></div>
          <div class="h-56 bg-zinc-950 border border-zinc-800 rounded-xl animate-pulse"></div>
        </div>
      } @else if (visibleTickets().length === 0) {
        <div class="bg-zinc-950 border border-dashed border-zinc-800 rounded-2xl p-10 text-center flex flex-col items-center gap-3">
          <div class="p-4 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-600">
            <lucide-icon [img]="TicketIcon" class="w-10 h-10 text-violet-500" aria-hidden="true" />
          </div>
          <h4 class="text-base font-black text-white uppercase tracking-wider">
            {{ activeTab() === 'past' ? 'No tienes eventos pasados' : 'Aún no tienes entradas reservadas' }}
          </h4>
          <p class="text-xs text-zinc-400 max-w-sm">
            {{
              activeTab() === 'past'
                ? 'Aquí aparecerá el historial de conciertos a los que ya asististe.'
                : 'Explora nuestra cartelera de conciertos y asegura tu lugar en la primera fila.'
            }}
          </p>
          <a
            routerLink="/"
            class="mt-2 px-5 py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-black text-xs uppercase tracking-wider rounded-lg shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all"
          >
            Explorar Eventos
          </a>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (item of visibleTickets(); track item.ticket.id) {
            <article
              class="print-ticket-card bg-zinc-950 border border-zinc-800/90 hover:border-violet-600/70 transition-all rounded-xl overflow-hidden flex flex-col justify-between relative shadow-xl group"
              [class.no-print]="printingTicketId() !== null && printingTicketId() !== item.ticket.id"
            >
              <div class="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-violet-600 via-purple-500 to-violet-600 z-10"></div>

              @if (item.event; as ev) {
                <div class="relative h-32 bg-zinc-900 overflow-hidden">
                  <img
                    [src]="ev.imageUrl || '/images/placeholder.svg'"
                    [alt]="ev.name"
                    loading="lazy"
                    class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div class="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent"></div>
                  <span class="absolute top-3 left-3 inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-violet-950/90 text-violet-300 border border-violet-700/80">
                    <lucide-icon [img]="ShieldCheckIcon" class="w-3 h-3" aria-hidden="true" />
                    Pase Válido
                  </span>
                </div>
              }

              <div class="p-5 flex-1 flex flex-col justify-between">
                <div class="flex items-start justify-between gap-3 mb-3">
                  <div class="min-w-0">
                    @if (!item.event) {
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-violet-950 text-violet-400 border border-violet-800 mb-1.5">
                        <lucide-icon [img]="ShieldCheckIcon" class="w-3 h-3" aria-hidden="true" />
                        Pase Válido
                      </span>
                    }
                    @if (item.event?.artist) {
                      <p class="text-[11px] font-extrabold uppercase tracking-widest text-fuchsia-400">
                        {{ item.event?.artist }}
                      </p>
                    }
                    <h4 class="text-lg font-black text-white uppercase tracking-tight line-clamp-1">
                      {{ item.event?.name || item.ticket.band || item.ticket.eventName || 'Evento #' + item.ticket.eventId }}
                    </h4>
                    <p class="text-xs font-bold text-violet-400 tracking-wider font-mono truncate">
                      Código: {{ item.ticket.code || '#' + item.ticket.id }}
                    </p>
                  </div>
                  <div class="p-2.5 bg-zinc-900 border border-zinc-800 rounded-lg shrink-0 text-white shadow-inner">
                    <lucide-icon [img]="QrCodeIcon" class="w-8 h-8 text-zinc-300" aria-hidden="true" />
                  </div>
                </div>

                @if (item.event; as ev) {
                  <div class="space-y-1 text-xs text-zinc-400 pb-3">
                    <p class="flex items-center gap-1.5">
                      <lucide-icon [img]="CalendarIcon" class="w-3.5 h-3.5 text-violet-400 shrink-0" aria-hidden="true" />
                      <span>{{ ev.eventDate | eventDate }} · {{ ev.eventTime }}</span>
                    </p>
                    <p class="flex items-center gap-1.5">
                      <lucide-icon [img]="MapPinIcon" class="w-3.5 h-3.5 text-violet-400 shrink-0" aria-hidden="true" />
                      <span>{{ ev.venue }} · {{ ev.cityName }}</span>
                    </p>
                  </div>
                }

                <div class="space-y-2 text-xs text-zinc-300 py-3 border-y border-zinc-900 my-1">
                  <div class="flex justify-between items-center text-xs">
                    <span class="text-zinc-500 font-extrabold uppercase">Titular:</span>
                    <span class="font-semibold text-zinc-200">
                      {{ item.ticket.customerName || displayName() }}
                    </span>
                  </div>
                  <div class="flex justify-between items-center text-xs">
                    <span class="text-zinc-500 font-extrabold uppercase">Valor Entrada:</span>
                    <span class="font-extrabold text-emerald-400">
                      {{ (item.ticket.unitPrice ?? item.ticket.totalPrice ?? 0) | clpPrice }}
                    </span>
                  </div>
                </div>

                <div class="flex items-center justify-between text-xs text-zinc-500 font-medium pt-2">
                  <span>Compra: {{ formatPurchaseDate(item.ticket.purchaseDate) }}</span>
                  <button
                    type="button"
                    (click)="printTicket(item.ticket.id)"
                    class="no-print text-zinc-400 hover:text-white inline-flex items-center gap-1.5 font-bold cursor-pointer transition-colors"
                    title="Imprimir entrada"
                  >
                    <lucide-icon [img]="PrinterIcon" class="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Imprimir</span>
                  </button>
                </div>
              </div>
            </article>
          }
        </div>
      }
    </div>
  `,
})
export class UserProfileComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly eventService = inject(EventService);
  private readonly route = inject(ActivatedRoute);

  protected readonly tickets = signal<UserTicket[]>([]);
  protected readonly eventsById = signal<Map<number, Event>>(new Map());
  protected readonly loading = signal(true);
  protected readonly printingTicketId = signal<string | number | null>(null);
  protected readonly activeTab = signal<'upcoming' | 'past'>('upcoming');

  protected readonly TicketIcon = Ticket;
  protected readonly BackIcon = ArrowLeft;
  protected readonly ShieldCheckIcon = ShieldCheck;
  protected readonly MailIcon = Mail;
  protected readonly QrCodeIcon = QrCode;
  protected readonly PrinterIcon = Printer;
  protected readonly CalendarIcon = Calendar;
  protected readonly MapPinIcon = MapPin;

  protected readonly displayName = computed(() => this.auth.user()?.fullName || 'Cliente Ticketera');

  protected readonly initials = computed(() =>
    this.displayName()
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2),
  );

  protected readonly enrichedTickets = computed<EnrichedTicket[]>(() => {
    const map = this.eventsById();
    return this.tickets().map((ticket) => ({
      ticket,
      event: ticket.eventId != null ? (map.get(Number(ticket.eventId)) ?? null) : null,
    }));
  });

  protected readonly upcomingTickets = computed(() =>
    this.enrichedTickets().filter((item) => !this.isPastEvent(item.event)),
  );

  protected readonly pastTickets = computed(() =>
    this.enrichedTickets().filter((item) => this.isPastEvent(item.event)),
  );

  protected readonly visibleTickets = computed(() =>
    this.activeTab() === 'past' ? this.pastTickets() : this.upcomingTickets(),
  );

  ngOnInit(): void {
    this.route.data.subscribe((data) => {
      this.activeTab.set(data['tab'] === 'past' ? 'past' : 'upcoming');
    });

    forkJoin({
      tickets: this.eventService.getMyTickets(),
      events: this.eventService.getAllEvents().pipe(catchError(() => of([] as Event[]))),
    }).subscribe(({ tickets, events }) => {
      const map = new Map<number, Event>();
      for (const ev of events) {
        map.set(ev.id, ev);
      }
      this.eventsById.set(map);
      this.tickets.set(tickets);
      this.loading.set(false);
    });
  }

  private isPastEvent(event: Event | null): boolean {
    if (!event) return false;
    return event.status === EventStatus.FINISHED || event.eventDate.getTime() < Date.now();
  }

  protected formatPurchaseDate(date?: string): string {
    return date ? date.replace('T', ' ').substring(0, 16) : 'Confirmado';
  }

  protected printTicket(ticketId: string | number): void {
    this.printingTicketId.set(ticketId);
    setTimeout(() => {
      window.print();
      this.printingTicketId.set(null);
    }, 50);
  }
}
