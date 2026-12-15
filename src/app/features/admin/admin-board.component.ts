import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ArrowLeft, Edit, LucideAngularModule, Plus, Shield, Trash2, Users, X } from 'lucide-angular';
import type { City, Event, UserTicket } from '../../core/models';
import { EventService } from '../../core/services/event.service';
import { PricePipe } from '../../shared/pipes/price.pipe';
import { EventDatePipe } from '../../shared/pipes/event-date.pipe';
import { EVENT_STATUS_LABELS } from '../../shared/utils/event-filter.utils';
import { AdminEventFormComponent } from './components/admin-event-form.component';
import { AdminCityManagerComponent } from './components/admin-city-manager.component';
import { StateViewComponent } from '../../shared/components/state-views/state-views.component';

@Component({
  selector: 'app-admin-board',
  imports: [
    RouterLink,
    LucideAngularModule,
    PricePipe,
    EventDatePipe,
    AdminEventFormComponent,
    AdminCityManagerComponent,
    StateViewComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-6" aria-label="Panel de administración">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-black uppercase tracking-wider text-white flex items-center gap-2">
            <lucide-icon [img]="ShieldIcon" class="w-5 h-5 text-fuchsia-400" aria-hidden="true" />
            <span>Panel de Administración</span>
          </h2>
          <p class="text-xs text-zinc-400 mt-0.5">
            Gestiona eventos, disponibilidad y ciudades de la cartelera.
          </p>
        </div>

        <div class="flex items-center gap-2.5">
          <a
            routerLink="/"
            class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 transition-colors"
          >
            <lucide-icon [img]="BackIcon" class="w-4 h-4" aria-hidden="true" />
            <span>Cartelera</span>
          </a>
          <button
            type="button"
            (click)="openCreateForm()"
            class="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
          >
            <lucide-icon [img]="PlusIcon" class="w-4 h-4" aria-hidden="true" />
            <span>Nuevo Evento</span>
          </button>
        </div>
      </div>

      @if (feedbackMessage()) {
        <div
          role="status"
          aria-live="polite"
          class="text-xs font-bold text-emerald-300 bg-emerald-950/60 border border-emerald-800/80 rounded-lg p-3"
        >
          {{ feedbackMessage() }}
        </div>
      }

      @if (errorMessage()) {
        <div
          role="alert"
          aria-live="polite"
          class="text-xs font-bold text-red-400 bg-red-950/70 border border-red-800/80 rounded-lg p-3"
        >
          {{ errorMessage() }}
        </div>
      }

      @if (showEventForm()) {
        <app-admin-event-form
          [cities]="cities()"
          [editingEvent]="editingEvent()"
          (saved)="onEventSaved()"
          (cancelled)="closeEventForm()"
        />
      }

      @if (selectedEventForBuyers(); as selectedEv) {
        <section class="rounded-2xl bg-zinc-950 border border-violet-600/40 p-5 space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <span class="text-[10px] font-black uppercase tracking-widest text-violet-400">
                Compradores del Evento
              </span>
              <h3 class="text-base font-black uppercase text-white">{{ selectedEv.name }}</h3>
            </div>
            <button
              type="button"
              (click)="closeBuyers()"
              aria-label="Cerrar lista de compradores"
              class="text-zinc-400 hover:text-white p-1 cursor-pointer"
            >
              <lucide-icon [img]="XIcon" class="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          @if (loadingBuyers()) {
            <p class="text-xs text-zinc-400">Cargando compradores...</p>
          } @else if (eventBuyers().length === 0) {
            <p class="text-xs text-zinc-400">Aún no hay entradas registradas para este evento.</p>
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="text-[10px] uppercase tracking-wider text-zinc-400 border-b border-zinc-800">
                  <tr>
                    <th class="py-2 pr-4">Código</th>
                    <th class="py-2 pr-4">Titular</th>
                    <th class="py-2 pr-4">Valor</th>
                    <th class="py-2">Fecha</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-zinc-800/70 text-zinc-200">
                  @for (t of eventBuyers(); track t.id) {
                    <tr>
                      <td class="py-2 pr-4 font-mono text-violet-400">{{ t.code || t.id }}</td>
                      <td class="py-2 pr-4 font-semibold">{{ t.customerName || '—' }}</td>
                      <td class="py-2 pr-4 text-emerald-400 font-bold">{{ (t.unitPrice ?? 0) | clpPrice }}</td>
                      <td class="py-2 text-zinc-400">{{ t.purchaseDate ? t.purchaseDate.replace('T', ' ').substring(0, 16) : '—' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      }

      @if (loading()) {
        <p role="status" class="text-xs text-zinc-400">Cargando datos de administración...</p>
      } @else if (events().length === 0) {
        <app-state-view
          kind="empty"
          title="No hay eventos registrados"
          message="Crea tu primer evento con el botón Nuevo Evento."
        />
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (ev of events(); track ev.id) {
            <article class="rounded-xl bg-zinc-950 border border-zinc-800 p-4 flex flex-col justify-between gap-3">
              <div class="space-y-1">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[10px] font-black uppercase tracking-widest text-fuchsia-400">
                    {{ ev.artist }}
                  </span>
                  <span class="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                    {{ statusLabels[ev.status] }}
                  </span>
                </div>
                <h3 class="text-sm font-black uppercase text-white">{{ ev.name }}</h3>
                <p class="text-xs text-zinc-400">
                  {{ ev.eventDate | eventDate }} · {{ ev.venue }} ({{ ev.cityName }})
                </p>
                <p class="text-xs text-zinc-300 font-semibold">
                  {{ ev.price | clpPrice }} · {{ ev.ticketsSold }}/{{ ev.capacity }} vendidas
                </p>
              </div>

              <div class="flex items-center justify-end gap-2 pt-3 border-t border-zinc-800/80 flex-wrap">
                <button
                  type="button"
                  (click)="viewBuyers(ev)"
                  class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-violet-950/60 border border-zinc-800 hover:border-violet-700 text-xs font-bold text-zinc-200 cursor-pointer"
                >
                  <lucide-icon [img]="UsersIcon" class="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
                  <span>Compradores</span>
                </button>
                <button
                  type="button"
                  (click)="openEditForm(ev)"
                  class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 cursor-pointer"
                >
                  <lucide-icon [img]="EditIcon" class="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Editar</span>
                </button>
                <button
                  type="button"
                  (click)="onDeleteEvent(ev)"
                  class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-red-950/70 border border-zinc-800 hover:border-red-800 text-xs font-bold text-zinc-300 hover:text-red-300 cursor-pointer"
                >
                  <lucide-icon [img]="TrashIcon" class="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Eliminar</span>
                </button>
              </div>
            </article>
          }
        </div>
      }

      <app-admin-city-manager [cities]="cities()" (changed)="loadData()" />
    </section>
  `,
})
export class AdminBoardComponent implements OnInit {
  private readonly eventService = inject(EventService);

  protected readonly events = signal<Event[]>([]);
  protected readonly cities = signal<City[]>([]);
  protected readonly loading = signal(true);
  protected readonly showEventForm = signal(false);
  protected readonly editingEvent = signal<Event | null>(null);
  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly selectedEventForBuyers = signal<Event | null>(null);
  protected readonly eventBuyers = signal<UserTicket[]>([]);
  protected readonly loadingBuyers = signal(false);

  protected readonly statusLabels = EVENT_STATUS_LABELS;
  protected readonly ShieldIcon = Shield;
  protected readonly BackIcon = ArrowLeft;
  protected readonly PlusIcon = Plus;
  protected readonly EditIcon = Edit;
  protected readonly TrashIcon = Trash2;
  protected readonly UsersIcon = Users;
  protected readonly XIcon = X;

  ngOnInit(): void {
    this.loadData();
  }

  protected loadData(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      events: this.eventService.getAllEvents(),
      cities: this.eventService.getAllCities(),
    }).subscribe({
      next: ({ events, cities }) => {
        this.events.set(events);
        this.cities.set(cities);
        this.loading.set(false);
      },
      error: (err: unknown) => {
        this.loading.set(false);
        this.errorMessage.set(
          err instanceof Error ? err.message : 'Error al cargar los datos de administración.',
        );
      },
    });
  }

  protected openCreateForm(): void {
    this.editingEvent.set(null);
    this.showEventForm.set(true);
    this.feedbackMessage.set(null);
  }

  protected openEditForm(event: Event): void {
    this.editingEvent.set(event);
    this.showEventForm.set(true);
    this.feedbackMessage.set(null);
  }

  protected closeEventForm(): void {
    this.showEventForm.set(false);
    this.editingEvent.set(null);
  }

  protected onEventSaved(): void {
    this.closeEventForm();
    this.feedbackMessage.set('Evento guardado correctamente.');
    this.loadData();
  }

  protected onDeleteEvent(event: Event): void {
    this.errorMessage.set(null);
    this.feedbackMessage.set(null);
    this.eventService.deleteEvent(event.id).subscribe({
      next: () => {
        this.feedbackMessage.set(`Evento "${event.name}" eliminado.`);
        this.loadData();
      },
      error: (err: unknown) => {
        this.errorMessage.set(
          err instanceof Error ? err.message : 'No se pudo eliminar el evento.',
        );
      },
    });
  }

  protected viewBuyers(event: Event): void {
    this.selectedEventForBuyers.set(event);
    this.loadingBuyers.set(true);
    this.eventService.getEventTickets(event.id).subscribe((tickets) => {
      this.eventBuyers.set(tickets);
      this.loadingBuyers.set(false);
    });
  }

  protected closeBuyers(): void {
    this.selectedEventForBuyers.set(null);
    this.eventBuyers.set([]);
  }
}
