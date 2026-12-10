import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CheckCircle2, LucideAngularModule, Ticket, X } from 'lucide-angular';
import { type Booking, type Event } from '../../../core/models';
import { BookingService } from '../../../core/services/booking.service';
import { AuthService } from '../../../core/services/auth.service';
import { PricePipe } from '../../../shared/pipes/price.pipe';

@Component({
  selector: 'app-booking-form',
  imports: [ReactiveFormsModule, LucideAngularModule, PricePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (event(); as ev) {
      <section
        aria-labelledby="booking-form-title"
        class="animate-fade-up rounded-2xl bg-zinc-950 border border-violet-600/50 p-6 shadow-2xl space-y-5"
      >
        <div class="flex items-start justify-between gap-4">
          <div>
            <span class="text-[10px] font-black uppercase tracking-widest text-violet-400">
              Reserva de Entradas
            </span>
            <h3 id="booking-form-title" class="text-xl font-black uppercase tracking-tight text-white">
              {{ ev.name }}
            </h3>
            <p class="text-xs text-zinc-400 mt-0.5">
              {{ ev.artist }} · {{ ev.venue }}, {{ ev.cityName }} · {{ availableTickets() }} disponibles
            </p>
          </div>
          <button
            type="button"
            (click)="cancelled.emit()"
            aria-label="Cerrar formulario de reserva"
            class="text-zinc-400 hover:text-white p-1 cursor-pointer"
          >
            <lucide-icon [img]="XIcon" class="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        @if (confirmedBooking(); as booking) {
          <div
            role="status"
            aria-live="polite"
            class="rounded-xl bg-emerald-950/50 border border-emerald-700/70 p-5 space-y-2"
          >
            <div class="flex items-center gap-2 text-emerald-300 font-black text-sm uppercase tracking-wider">
              <lucide-icon [img]="CheckIcon" class="w-5 h-5" aria-hidden="true" />
              <span>¡Reserva confirmada!</span>
            </div>
            <p class="text-xs text-zinc-300">
              Código: <strong class="text-white">{{ booking.id }}</strong> ·
              {{ booking.quantity }} entrada(s) · Total:
              <strong class="text-white">{{ booking.totalPrice | clpPrice }}</strong>
            </p>
            <button
              type="button"
              (click)="cancelled.emit()"
              class="mt-2 px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white cursor-pointer"
            >
              Volver a la cartelera
            </button>
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="grid grid-cols-1 md:grid-cols-3 gap-4" novalidate>
            <div class="space-y-1.5">
              <label for="booking-name" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
                Nombre completo
              </label>
              <input
                id="booking-name"
                type="text"
                formControlName="customerName"
                autocomplete="name"
                placeholder="Tu nombre"
                class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600"
              />
            </div>

            <div class="space-y-1.5">
              <label for="booking-email" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
                Email
              </label>
              <input
                id="booking-email"
                type="email"
                formControlName="customerEmail"
                autocomplete="email"
                placeholder="correo@ejemplo.com"
                class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600"
              />
            </div>

            <div class="space-y-1.5">
              <label for="booking-quantity" class="block text-[11px] font-extrabold uppercase tracking-wider text-zinc-300">
                Cantidad (máx. {{ maxQuantity() }})
              </label>
              <input
                id="booking-quantity"
                type="number"
                min="1"
                [max]="maxQuantity()"
                formControlName="quantity"
                class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-600"
              />
            </div>

            @if (errorMessage()) {
              <div
                role="alert"
                aria-live="polite"
                class="md:col-span-3 text-xs font-bold text-red-400 bg-red-950/70 border border-red-800/80 rounded-lg p-3"
              >
                {{ errorMessage() }}
              </div>
            }

            <div class="md:col-span-3 flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-zinc-800">
              <div>
                <span class="block text-[10px] font-bold uppercase tracking-widest text-zinc-500">Total a pagar</span>
                <span class="text-2xl font-black text-white">{{ totalPrice() | clpPrice }}</span>
              </div>

              <button
                type="submit"
                [disabled]="submitting()"
                class="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-black uppercase tracking-wider border border-violet-500 transition-all cursor-pointer"
              >
                <lucide-icon [img]="TicketIcon" class="w-4 h-4" aria-hidden="true" />
                <span>{{ submitting() ? 'Procesando...' : 'Confirmar Reserva' }}</span>
              </button>
            </div>
          </form>
        }
      </section>
    }
  `,
})
export class BookingFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly bookingService = inject(BookingService);
  private readonly authService = inject(AuthService);

  readonly event = input<Event | null>(null);
  readonly cancelled = output<void>();
  readonly booked = output<Booking>();

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly confirmedBooking = signal<Booking | null>(null);

  protected readonly XIcon = X;
  protected readonly TicketIcon = Ticket;
  protected readonly CheckIcon = CheckCircle2;

  protected readonly form = this.fb.nonNullable.group({
    customerName: ['', [Validators.required]],
    customerEmail: ['', [Validators.required, Validators.email]],
    quantity: [1, [Validators.required, Validators.min(1)]],
  });

  protected readonly availableTickets = computed(() => {
    const ev = this.event();
    return ev ? Math.max(0, ev.capacity - ev.ticketsSold) : 0;
  });

  protected readonly maxQuantity = computed(() => Math.min(10, Math.max(1, this.availableTickets())));

  protected readonly totalPrice = computed(() => {
    const ev = this.event();
    const qty = Number(this.form.controls.quantity.value) || 0;
    return ev ? ev.price * Math.max(0, qty) : 0;
  });

  constructor() {
    effect(() => {
      const ev = this.event();
      const user = this.authService.user();
      if (ev) {
        this.confirmedBooking.set(null);
        this.errorMessage.set(null);
        this.form.patchValue({
          customerName: user?.fullName ?? '',
          customerEmail: user?.email ?? '',
          quantity: 1,
        });
      }
    });
  }

  protected onSubmit(): void {
    const ev = this.event();
    if (!ev) return;

    const { customerName, customerEmail, quantity } = this.form.getRawValue();
    if (customerName.trim() === '' || customerEmail.trim() === '' || this.form.controls.customerEmail.invalid) {
      this.errorMessage.set('Ingresa un nombre y correo electrónico válidos.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > this.maxQuantity()) {
      this.errorMessage.set(`La cantidad debe estar entre 1 y ${this.maxQuantity()}.`);
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.bookingService
      .createBooking({
        eventId: ev.id,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        quantity,
        unitPrice: ev.price,
      })
      .subscribe({
        next: (booking) => {
          this.submitting.set(false);
          this.confirmedBooking.set(booking);
          this.booked.emit(booking);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.errorMessage.set(
            err instanceof Error ? err.message : 'No fue posible completar la reserva.',
          );
        },
      });
  }
}
