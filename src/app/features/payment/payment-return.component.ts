import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  LucideAngularModule,
  Ticket,
  XCircle,
} from 'lucide-angular';
import {
  PaymentService,
  type ConfirmPaymentResponse,
} from '../../core/services/payment.service';
import { CartService } from '../../core/services/cart.service';
import { PricePipe } from '../../shared/pipes/price.pipe';

@Component({
  selector: 'app-payment-return',
  imports: [RouterLink, LucideAngularModule, PricePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-live="polite"
      class="animate-fade-up max-w-xl mx-auto my-8 rounded-2xl bg-zinc-950 border border-zinc-800 p-6 md:p-8 shadow-2xl space-y-5"
    >
      @if (loading()) {
        <div class="text-center space-y-3 py-6" role="status">
          <div class="inline-block w-8 h-8 border-2 border-violet-500/40 border-t-violet-500 rounded-full animate-spin"></div>
          <h2 class="text-lg font-black uppercase tracking-wider text-white">
            Confirmando tu pago...
          </h2>
          <p class="text-xs text-zinc-400">
            Estamos validando la transacción con Webpay Plus. No cierres esta ventana.
          </p>
        </div>
      } @else if (result(); as res) {
        @if (res.status === 'AUTHORIZED') {
          <div class="space-y-4">
            <div class="flex items-center gap-3">
              <div class="p-3 rounded-full bg-emerald-950/80 border border-emerald-700/80">
                <lucide-icon [img]="CheckIcon" class="w-7 h-7 text-emerald-400" aria-hidden="true" />
              </div>
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-emerald-400">
                  Webpay Plus · Aprobado
                </span>
                <h2 class="text-xl font-black uppercase tracking-tight text-white">
                  ¡Pago Confirmado!
                </h2>
              </div>
            </div>

            <div class="rounded-xl bg-zinc-900/80 border border-zinc-800 p-4 space-y-2 text-xs">
              <div class="flex justify-between">
                <span class="text-zinc-400 uppercase font-bold">Orden de compra</span>
                <span class="font-mono font-bold text-white">{{ res.buyOrder }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-zinc-400 uppercase font-bold">Monto pagado</span>
                <span class="font-black text-emerald-400">{{ res.amount | clpPrice }}</span>
              </div>
              <div class="flex justify-between">
                <span class="text-zinc-400 uppercase font-bold">Entradas</span>
                <span class="font-bold text-white">{{ res.quantity }}</span>
              </div>
              @if (res.authorizationCode) {
                <div class="flex justify-between">
                  <span class="text-zinc-400 uppercase font-bold">Código autorización</span>
                  <span class="font-mono text-zinc-200">{{ res.authorizationCode }}</span>
                </div>
              }
              @if (res.cardLast4) {
                <div class="flex justify-between">
                  <span class="text-zinc-400 uppercase font-bold">Tarjeta</span>
                  <span class="font-mono text-zinc-200 inline-flex items-center gap-1">
                    <lucide-icon [img]="CardIcon" class="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
                    •••• {{ res.cardLast4 }}
                  </span>
                </div>
              }
            </div>

            <div class="flex flex-wrap gap-3 pt-2">
              <a
                routerLink="/profile"
                class="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider transition-colors"
              >
                <lucide-icon [img]="TicketIcon" class="w-4 h-4" aria-hidden="true" />
                <span>Ver mis entradas</span>
              </a>
              <a
                routerLink="/"
                class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold uppercase tracking-wider transition-colors"
              >
                <lucide-icon [img]="BackIcon" class="w-4 h-4" aria-hidden="true" />
                <span>Cartelera</span>
              </a>
            </div>
          </div>
        } @else {
          <div class="text-center space-y-4 py-2">
            <div class="inline-flex p-3 rounded-full bg-red-950/70 border border-red-800/80">
              <lucide-icon [img]="ErrorIcon" class="w-8 h-8 text-red-400" aria-hidden="true" />
            </div>
            <h2 class="text-xl font-black uppercase tracking-tight text-white">
              {{ res.status === 'ABORTED' ? 'Pago Anulado' : 'Pago Rechazado' }}
            </h2>
            <p class="text-xs text-zinc-400 max-w-sm mx-auto">
              {{
                res.status === 'ABORTED'
                  ? 'Cancelaste el pago en Webpay. No se realizó ningún cargo.'
                  : 'La transacción fue rechazada por el medio de pago. Puedes intentarlo nuevamente.'
              }}
            </p>
            <a
              routerLink="/"
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider transition-colors"
            >
              <lucide-icon [img]="BackIcon" class="w-4 h-4" aria-hidden="true" />
              <span>Volver a la cartelera</span>
            </a>
          </div>
        }
      } @else {
        <div class="text-center space-y-4 py-2" role="alert">
          <div class="inline-flex p-3 rounded-full bg-red-950/70 border border-red-800/80">
            <lucide-icon [img]="ErrorIcon" class="w-8 h-8 text-red-400" aria-hidden="true" />
          </div>
          <h2 class="text-xl font-black uppercase tracking-tight text-white">
            No pudimos confirmar el pago
          </h2>
          <p class="text-xs text-zinc-400">{{ errorMessage() }}</p>
          <a
            routerLink="/"
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-bold uppercase tracking-wider"
          >
            <lucide-icon [img]="BackIcon" class="w-4 h-4" aria-hidden="true" />
            <span>Volver a la cartelera</span>
          </a>
        </div>
      }
    </section>
  `,
})
export class PaymentReturnComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly paymentService = inject(PaymentService);
  private readonly cartService = inject(CartService);

  protected readonly loading = signal(true);
  protected readonly result = signal<ConfirmPaymentResponse | null>(null);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly CheckIcon = CheckCircle2;
  protected readonly ErrorIcon = XCircle;
  protected readonly CardIcon = CreditCard;
  protected readonly TicketIcon = Ticket;
  protected readonly BackIcon = ArrowLeft;

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParamMap;
    const tokenWs = qp.get('token_ws');
    const tbkToken = qp.get('TBK_TOKEN');

    if (tokenWs) {
      this.paymentService.confirmPayment(tokenWs).subscribe({
        next: (res) => {
          this.result.set(res);
          if (res.status === 'AUTHORIZED') {
            this.cartService.clear();
          }
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('Ocurrió un error al confirmar la transacción con el servidor.');
          this.loading.set(false);
        },
      });
    } else if (tbkToken) {
      this.paymentService.abortPayment(tbkToken).subscribe({
        next: (res) => {
          this.result.set(res);
          this.loading.set(false);
        },
        error: () => {
          this.errorMessage.set('El pago fue cancelado en Webpay.');
          this.loading.set(false);
        },
      });
    } else {
      this.errorMessage.set('No se recibió un token de transacción válido.');
      this.loading.set(false);
    }
  }
}
