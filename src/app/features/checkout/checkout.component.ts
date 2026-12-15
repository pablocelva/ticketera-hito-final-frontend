import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  AlertCircle,
  ArrowLeft,
  CreditCard,
  Lock,
  LucideAngularModule,
  Mail,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-angular';
import { CartService } from '../../core/services/cart.service';
import { AuthService } from '../../core/services/auth.service';
import { PaymentService } from '../../core/services/payment.service';
import { PricePipe } from '../../shared/pipes/price.pipe';
import { EventDatePipe } from '../../shared/pipes/event-date.pipe';

@Component({
  selector: 'app-checkout',
  imports: [RouterLink, ReactiveFormsModule, LucideAngularModule, PricePipe, EventDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="animate-fade-up space-y-6 pb-10" aria-labelledby="checkout-title">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span class="text-[10px] font-black uppercase tracking-widest text-violet-400">
            Checkout Seguro
          </span>
          <h2 id="checkout-title" class="text-xl md:text-2xl font-black uppercase tracking-tight text-white">
            Finalizar Compra
          </h2>
        </div>

        <a
          routerLink="/"
          class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-bold text-zinc-200 transition-colors"
        >
          <lucide-icon [img]="BackIcon" class="w-4 h-4" aria-hidden="true" />
          <span>Volver a la cartelera</span>
        </a>
      </div>

      @if (cart.items().length > 0) {
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <!-- Datos del comprador -->
          <div class="lg:col-span-7 rounded-2xl bg-zinc-950 border border-zinc-800 p-6 space-y-5">
            <div>
              <h3 class="text-base font-black uppercase tracking-wider text-white">
                Datos del Titular
              </h3>
              <p class="text-xs text-zinc-400 mt-0.5">
                Las entradas quedarán asociadas a este correo electrónico.
              </p>
            </div>

            <form [formGroup]="form" (ngSubmit)="onPayWithWebpay()" class="space-y-4" novalidate>
              <div class="space-y-1.5">
                <label
                  for="checkout-name"
                  class="text-xs font-extrabold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5"
                >
                  <lucide-icon [img]="UserIcon" class="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Nombre completo</span>
                </label>
                <input
                  id="checkout-name"
                  type="text"
                  formControlName="customerName"
                  autocomplete="name"
                  placeholder="Nombre y apellido"
                  class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600"
                />
              </div>

              <div class="space-y-1.5">
                <label
                  for="checkout-email"
                  class="text-xs font-extrabold uppercase tracking-wider text-zinc-300 flex items-center gap-1.5"
                >
                  <lucide-icon [img]="MailIcon" class="w-3.5 h-3.5 text-zinc-400" aria-hidden="true" />
                  <span>Email</span>
                </label>
                <input
                  id="checkout-email"
                  type="email"
                  formControlName="customerEmail"
                  autocomplete="email"
                  placeholder="ejemplo@correo.com"
                  class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-violet-600 focus:ring-1 focus:ring-violet-600"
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

              <button
                type="submit"
                [disabled]="submitting()"
                class="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-black text-xs md:text-sm uppercase tracking-wider border border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.25)] transition-all cursor-pointer"
              >
                @if (submitting()) {
                  <span class="inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                  <span>Redirigiendo a Webpay...</span>
                } @else {
                  <lucide-icon [img]="CardIcon" class="w-4 h-4" aria-hidden="true" />
                  <span>Pagar {{ cart.totalPrice() | clpPrice }} con Webpay Plus</span>
                }
              </button>
            </form>
          </div>

          <!-- Resumen de la orden -->
          <aside class="lg:col-span-5 rounded-2xl bg-zinc-950 border border-zinc-800 p-6 space-y-4">
            <h3 class="text-sm font-black uppercase tracking-wider text-white">
              Resumen de tu Orden
            </h3>

            <div class="space-y-3 pb-4 border-b border-zinc-800">
              @for (current of cart.items(); track current.event.id) {
                <div class="flex gap-3">
                  <img
                    [src]="current.event.imageUrl || '/images/placeholder.svg'"
                    [alt]="current.event.name"
                    class="w-16 h-16 rounded-xl object-cover object-top shrink-0 bg-zinc-900"
                  />
                  <div class="min-w-0 flex-1">
                    <p class="text-[10px] font-extrabold uppercase tracking-widest text-fuchsia-400">
                      {{ current.event.artist }}
                    </p>
                    <p class="text-sm font-black text-white uppercase truncate">
                      {{ current.event.name }}
                    </p>
                    <p class="text-xs text-zinc-400 mt-0.5">
                      {{ current.event.eventDate | eventDate }} · {{ current.quantity }} × {{ current.event.price | clpPrice }}
                    </p>
                  </div>
                </div>
              }
            </div>

            <div class="space-y-2 text-xs">
              <div class="flex justify-between text-zinc-300">
                <span>Total entradas ({{ cart.totalItems() }})</span>
                <span class="font-bold text-white">{{ cart.totalPrice() | clpPrice }}</span>
              </div>
              <div class="flex justify-between text-zinc-400">
                <span>Cargo por servicio</span>
                <span class="text-emerald-400 font-bold">$0 (Directo del artista)</span>
              </div>
              <div class="flex justify-between text-base font-black text-white pt-3 border-t border-zinc-800">
                <span>Total a pagar</span>
                <span>{{ cart.totalPrice() | clpPrice }}</span>
              </div>
            </div>

            <div class="pt-2 flex flex-wrap gap-2">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-300">
                <lucide-icon [img]="LockIcon" class="w-3 h-3 text-emerald-400" aria-hidden="true" />
                Pago cifrado Webpay Plus
              </span>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-zinc-900 border border-zinc-800 text-[10px] font-bold text-zinc-300">
                <lucide-icon [img]="ShieldIcon" class="w-3 h-3 text-emerald-400" aria-hidden="true" />
                Sin datos de tarjeta en servidor
              </span>
            </div>
          </aside>
        </div>
      } @else {
        <div class="rounded-2xl bg-zinc-950 border border-dashed border-zinc-800 p-10 text-center space-y-3">
          <div class="inline-flex p-4 rounded-full bg-zinc-900 border border-zinc-800">
            <lucide-icon [img]="BagIcon" class="w-8 h-8 text-violet-400" aria-hidden="true" />
          </div>
          <h3 class="text-base font-black uppercase tracking-wider text-white">
            No tienes entradas en tu carrito
          </h3>
          <p class="text-xs text-zinc-400 max-w-sm mx-auto">
            Explora la cartelera y selecciona un evento antes de ir al checkout.
          </p>
          <a
            routerLink="/"
            class="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider"
          >
            Explorar Cartelera
          </a>
        </div>
      }
    </section>
  `,
})
export class CheckoutComponent {
  protected readonly cart = inject(CartService);
  private readonly auth = inject(AuthService);
  private readonly paymentService = inject(PaymentService);
  private readonly fb = inject(FormBuilder);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly BackIcon = ArrowLeft;
  protected readonly UserIcon = User;
  protected readonly MailIcon = Mail;
  protected readonly CardIcon = CreditCard;
  protected readonly AlertIcon = AlertCircle;
  protected readonly LockIcon = Lock;
  protected readonly ShieldIcon = ShieldCheck;
  protected readonly BagIcon = ShoppingBag;

  protected readonly form = this.fb.nonNullable.group({
    customerName: ['', [Validators.required]],
    customerEmail: ['', [Validators.required, Validators.email]],
  });

  constructor() {
    effect(() => {
      const user = this.auth.user();
      if (user) {
        this.form.patchValue({
          customerName: user.fullName ?? '',
          customerEmail: user.email ?? '',
        });
      }
    });
  }

  protected onPayWithWebpay(): void {
    const items = this.cart.items();
    if (items.length === 0) {
      this.errorMessage.set('Tu carrito está vacío.');
      return;
    }
    const primary = items[0];

    const { customerName, customerEmail } = this.form.getRawValue();
    if (customerName.trim() === '' || customerEmail.trim() === '' || this.form.controls.customerEmail.invalid) {
      this.errorMessage.set('Ingresa un nombre y correo electrónico válidos.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    this.paymentService
      .initPayment({
        eventId: primary.event.id,
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim(),
        quantity: primary.quantity,
        returnUrl: `${window.location.origin}/payment/return`,
        items: items.map((i) => ({ eventId: i.event.id, quantity: i.quantity })),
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
