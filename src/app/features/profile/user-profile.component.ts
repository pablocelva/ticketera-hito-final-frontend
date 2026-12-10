import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowLeft, LucideAngularModule, Ticket } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { EventService } from '../../core/services/event.service';
import type { UserTicket } from '../../core/models';
import { PricePipe } from '../../shared/pipes/price.pipe';
import { StateViewComponent } from '../../shared/components/state-views/state-views.component';

@Component({
  selector: 'app-user-profile',
  imports: [RouterLink, LucideAngularModule, PricePipe, StateViewComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-6" aria-label="Mis entradas">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-black uppercase tracking-wider text-white flex items-center gap-2">
            <lucide-icon [img]="TicketIcon" class="w-5 h-5 text-violet-400" aria-hidden="true" />
            <span>Mis Entradas</span>
          </h2>
          @if (auth.user(); as current) {
            <p class="text-xs text-zinc-400 mt-1">
              {{ current.fullName }} · {{ current.email }}
            </p>
          }
        </div>

        <a
          routerLink="/"
          class="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 transition-colors"
        >
          <lucide-icon [img]="BackIcon" class="w-4 h-4" aria-hidden="true" />
          <span>Volver a la cartelera</span>
        </a>
      </div>

      @if (loading()) {
        <p role="status" class="text-xs text-zinc-400">Cargando tus entradas...</p>
      } @else if (tickets().length === 0) {
        <app-state-view
          kind="empty"
          title="Aún no tienes entradas"
          message="Cuando reserves entradas para un evento, aparecerán aquí."
        />
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          @for (ticket of tickets(); track ticket.id) {
            <article class="rounded-xl bg-zinc-950 border border-zinc-800 p-4 space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-xs font-black uppercase tracking-wider text-violet-400">
                  {{ ticket.status }}
                </span>
                <span class="text-[11px] font-mono text-zinc-500">#{{ ticket.id }}</span>
              </div>
              <h3 class="text-base font-black text-white">
                {{ ticket.eventName || 'Evento #' + ticket.eventId }}
              </h3>
              <p class="text-xs text-zinc-400">
                Cantidad: <strong class="text-zinc-200">{{ ticket.quantity }}</strong> ·
                Total: <strong class="text-white">{{ ticket.totalPrice | clpPrice }}</strong>
              </p>
            </article>
          }
        </div>
      }
    </section>
  `,
})
export class UserProfileComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  private readonly eventService = inject(EventService);

  protected readonly tickets = signal<UserTicket[]>([]);
  protected readonly loading = signal(true);

  protected readonly TicketIcon = Ticket;
  protected readonly BackIcon = ArrowLeft;

  ngOnInit(): void {
    this.eventService.getMyTickets().subscribe((data) => {
      this.tickets.set(data);
      this.loading.set(false);
    });
  }
}
