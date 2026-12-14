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
import { AlertCircle, CheckCircle2, CreditCard, LucideAngularModule, Mail, Ticket, User } from 'lucide-angular';
import { type Booking, type Event } from '../../../core/models';
import { BookingService } from '../../../core/services/booking.service';
import { AuthService } from '../../../core/services/auth.service';
import { PaymentService } from '../../../core/services/payment.service';
import { PricePipe } from '../../../shared/pipes/price.pipe';

@Component({
  selector: 'app-booking-form',
  imports: [ReactiveFormsModule, LucideAngularModule, PricePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-labelledby="booking-form-title"
      class="animate-fade-up w-full bg-zinc-950 border border-zinc-800/90 rounded-xl p-5 md:p-6 shadow-xl relative overflow-hidden"
    >
      <div class="absolute top-0 right-0 w-32 h-32 bg-violet-600/10 rounded-full blur-2xl pointer-events-none"></div>

      <header class="mb-4">
        <div class="flex items-center gap-2 mb-1">
          <lucide-icon [img]="TicketIcon" class="w-5 h-5 text-violet-500" aria-hidden="true" />
          <h2 id="booking-form-title" class="text-lg md:text-xl font-black uppercase tracking-tight text-white">
            Reserva de Entradas
          </h2>
        </div>
        <p class="text-xs text-zinc-400">
          Completa tus datos para asegurar tu lugar en el evento.
        </p>
      </header>

      @if (event(); as ev) {
        <div class="mb-4 p-3 bg-zinc-900/90 border border-zinc-800 rounded-lg flex items-center justify-between gap-3">
          <div class="flex items-center gap-2 overflow-hidden">
            <span class="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-violet-950 text-violet-300 border border-violet-800 shrink-0">
              SELECCIONADO
            </span>
            <span class="text-xs font-bold text-white truncate">{{ eventDisplayName() }}</span>
          </div>
          <span class="text-xs font-semibold text-zinc-400 shrink-0">
            {{ ev.price | clpPrice }} c/u
          </span>
        </div>
      }

      @if (confirmedBooking(); as booking) {
        <div
          role="status"
          aria-live="polite"
          class="rounded-xl bg-emerald-950/50 border border-emerald-700/70 p-5 space-y-3"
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
            (click)="resetBooking()"
            class="px-4 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-bold text-white cursor-pointer"
          >
            Hacer otra reserva
          </button>
        </div>
      } @else {
        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4" novalidate>
          <div class="space-y-1.5">
            <label
              for="booking-name"
              class="text-xs font-extrabold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5"
            >
              <lucide-icon [img]="UserIcon" class="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>Nombre completo</span>
            </label>
            <input
              id="booking-name"
              type="text"
              formControlName="customerName"
              autocomplete="name"
              placeholder="Nombre y apellido"
              class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150"
            />
          </div>

          <div class="space-y-1.5">
            <label
              for="booking-email"
              class="text-xs font-extrabold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5"
            >
              <lucide-icon [img]="MailIcon" class="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>Email</span>
            </label>
            <input
              id="booking-email"
              type="email"
              formControlName="customerEmail"
              autocomplete="email"
              placeholder="ejemplo@correo.com"
              class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150"
            />
          </div>

          <div class="space-y-1.5">
            <label
              for="booking-quantity"
              class="text-xs font-extrabold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5"
            >
              <lucide-icon [img]="TicketIcon" class="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
              <span>Cantidad de entradas</span>
            </label>
            <input
              id="booking-quantity"
              type="number"
              min="1"
              max="10"
              formControlName="quantity"
              placeholder="1"
              class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600 transition-all duration-150"
            />
          </div>

          @if (errorMessage()) {
            <div
              role="alert"
              aria-live="polite"
              class="text-xs font-bold text-red-400 bg-red-950/70 border border-red-800/80 rounded-lg p-3 flex items-center gap-2"
            >
              <lucide-icon [img]="AlertIcon" class="w-4 h-4 shrink-0 text-red-400" aria-hidden="true" />
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="submit"
              [disabled]="submitting()"
              class="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-black text-xs md:text-sm uppercase tracking-wider border border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all duration-150 cursor-pointer"
            >
              @if (submitting()) {
                <span class="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                <span>Procesando...</span>
              } @else {
                <lucide-icon [img]="TicketIcon" class="w-4 h-4" aria-hidden="true" />
                <span>Reservar</span>
              }
            </button>

            <button
              type="button"
              [disabled]="submitting()"
              (click)="onPayWithWebpay()"
              class="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs md:text-sm uppercase tracking-wider border border-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.25)] transition-all duration-150 cursor-pointer"
            >
              <lucide-icon [img]="CardIcon" class="w-4 h-4" aria-hidden="true" />
              <span>Pagar con Webpay</span>
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class BookingFormComponent {
  private readonly fb = inject(FormBuilder);
  private readonly bookingService = inject(BookingService);
  private readonly authService = inject(AuthService);
  private readonly paymentService = inject(PaymentService);

  readonly event = input<Event | null>(null);
  readonly booked = output<Booking>();

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly confirmedBooking = signal<Booking | null>(null);

  protected readonly TicketIcon = Ticket;
  protected readonly UserIcon = User;
  protected readonly MailIcon = Mail;
  protected readonly CheckIcon = CheckCircle2;
  protected readonly AlertIcon = AlertCircle;
  protected readonly CardIcon = CreditCard;

  protected readonly form = this.fb.nonNullable.group({
    customerName: ['', [Validators.required]],
    customerEmail: ['', [Validators.required, Validators.email]],
    quantity: [1, [Validators.required, Validators.min(1), Validators.max(10)]],
  });

  protected readonly eventDisplayName = computed(() => {
    const ev = this.event();
    if (!ev) return '';
    const artist = ev.artist.trim();
    return artist !== '' ? `${artist} - ${ev.name}` : ev.name;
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

  protected resetBooking(): void {
    this.confirmedBooking.set(null);
    this.errorMessage.set(null);
  }

  protected onSubmit(): void {
    const ev = this.event();
    if (!ev) {
      this.errorMessage.set('Selecciona un evento para reservar.');
      return;
    }

    const { customerName, customerEmail, quantity } = this.form.getRawValue();
    if (customerName.trim() === '') {
      this.errorMessage.set('El nombre es requerido.');
      return;
    }
    if (customerEmail.trim() === '' || this.form.controls.customerEmail.invalid) {
      this.errorMessage.set('Por favor, ingresa un correo electrónico válido.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      this.errorMessage.set('La cantidad de entradas debe ser entre 1 y 10.');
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

  protected onPayWithWebpay(): void {
    const ev = this.event();
    if (!ev) {
      this.errorMessage.set('Selecciona un evento para pagar.');
      return;
    }

    const { customerName, customerEmail, quantity } = this.form.getRawValue();
    if (customerName.trim() === '' || customerEmail.trim() === '' || this.form.controls.customerEmail.invalid) {
      this.errorMessage.set('Completa tu nombre y correo electrónico válidos.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
      this.errorMessage.set('La cantidad de entradas debe ser entre 1 y 10.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.paymentService
      .initPayment({
        eventId: ev.id,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        quantity,
        returnUrl: `${window.location.origin}/payment/return`,
      })
      .subscribe({
        next: (res) => {
          this.paymentService.redirectToWebpay(res.redirectUrl, res.token);
        },
        error: () => {
          this.submitting.set(false);
          this.errorMessage.set('No se pudo iniciar el pago con Webpay. Inténtalo nuevamente.');
        },
      });
  }
}
