import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  ArrowRight,
  LucideAngularModule,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-angular';
import { CartService } from '../../../core/services/cart.service';
import { PricePipe } from '../../pipes/price.pipe';
import { EventDatePipe } from '../../pipes/event-date.pipe';

@Component({
  selector: 'app-cart-drawer',
  imports: [LucideAngularModule, PricePipe, EventDatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'onClose()',
  },
  template: `
    <div
      class="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs transition-opacity duration-300"
      [class]="cart.drawerOpen() ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'"
      [attr.aria-hidden]="!cart.drawerOpen()"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cart-drawer-title"
      (click)="onBackdropClick($event)"
    >
      <aside
        class="w-full max-w-md bg-zinc-950 border-l border-zinc-800 h-full flex flex-col justify-between shadow-2xl transition-transform duration-300 ease-out"
        [class]="cart.drawerOpen() ? 'translate-x-0' : 'translate-x-full'"
        (click)="$event.stopPropagation()"
      >
          <!-- Header -->
          <div class="p-5 border-b border-zinc-800 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <lucide-icon [img]="BagIcon" class="w-5 h-5 text-violet-400" aria-hidden="true" />
              <h2 id="cart-drawer-title" class="text-base font-black uppercase tracking-wider text-white">
                Tu Carrito
              </h2>
            </div>
            <button
              type="button"
              (click)="onClose()"
              aria-label="Cerrar carrito"
              class="text-zinc-400 hover:text-white p-1 cursor-pointer transition-colors"
            >
              <lucide-icon [img]="XIcon" class="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <!-- Content -->
          <div class="p-5 flex-1 overflow-y-auto space-y-3">
            @if (cart.items().length > 0) {
              @for (current of cart.items(); track current.event.id) {
                <div class="rounded-xl bg-zinc-900/80 border border-zinc-800 p-4 space-y-3">
                  <div class="flex gap-3">
                    <img
                      [src]="current.event.imageUrl || '/images/placeholder.svg'"
                      [alt]="current.event.name"
                      class="w-16 h-16 rounded-lg object-cover object-top shrink-0 bg-zinc-800"
                    />
                    <div class="min-w-0 flex-1">
                      <p class="text-[10px] font-extrabold uppercase tracking-widest text-fuchsia-400">
                        {{ current.event.artist }}
                      </p>
                      <h3 class="text-sm font-black text-white uppercase truncate">
                        {{ current.event.name }}
                      </h3>
                      <p class="text-xs text-zinc-400 mt-0.5">
                        {{ current.event.eventDate | eventDate }} · {{ current.event.venue }}
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center justify-between pt-3 border-t border-zinc-800">
                    <div class="inline-flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-lg p-1">
                      <button
                        type="button"
                        (click)="cart.updateQuantity(current.event.id, current.quantity - 1)"
                        aria-label="Disminuir cantidad"
                        class="p-1.5 text-zinc-300 hover:text-white cursor-pointer"
                      >
                        <lucide-icon [img]="MinusIcon" class="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span class="w-6 text-center text-xs font-black text-white" aria-live="polite">
                        {{ current.quantity }}
                      </span>
                      <button
                        type="button"
                        (click)="cart.updateQuantity(current.event.id, current.quantity + 1)"
                        aria-label="Aumentar cantidad"
                        class="p-1.5 text-zinc-300 hover:text-white cursor-pointer"
                      >
                        <lucide-icon [img]="PlusIcon" class="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div class="flex items-center gap-3">
                      <span class="text-sm font-black text-white">
                        {{ (current.event.price * current.quantity) | clpPrice }}
                      </span>
                      <button
                        type="button"
                        (click)="cart.removeEvent(current.event.id)"
                        aria-label="Quitar del carrito"
                        class="text-zinc-500 hover:text-red-400 p-1 cursor-pointer transition-colors"
                      >
                        <lucide-icon [img]="TrashIcon" class="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              }
            } @else {
              <div class="h-full flex flex-col items-center justify-center text-center space-y-3 py-12">
                <div class="p-4 rounded-full bg-zinc-900 border border-zinc-800">
                  <lucide-icon [img]="BagIcon" class="w-8 h-8 text-zinc-500" aria-hidden="true" />
                </div>
                <p class="text-sm font-black uppercase tracking-wider text-white">
                  Tu carrito está vacío
                </p>
                <p class="text-xs text-zinc-400 max-w-xs">
                  Selecciona un evento de la cartelera para agregar tus entradas.
                </p>
              </div>
            }
          </div>

          <!-- Footer -->
          @if (cart.items().length > 0) {
            <div class="p-5 border-t border-zinc-800 space-y-4 bg-zinc-950">
              <div class="flex items-center justify-between" aria-live="polite">
                <span class="text-xs font-bold uppercase tracking-wider text-zinc-400">Total</span>
                <span class="text-xl font-black text-white">{{ cart.totalPrice() | clpPrice }}</span>
              </div>
              <button
                type="button"
                (click)="goToCheckout()"
                class="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider border border-violet-500 shadow-[0_0_15px_rgba(139,92,246,0.3)] transition-all cursor-pointer"
              >
                <span>Continuar al pago</span>
                <lucide-icon [img]="ArrowIcon" class="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          }
      </aside>
    </div>
  `,
})
export class CartDrawerComponent {
  protected readonly cart = inject(CartService);
  private readonly router = inject(Router);

  protected readonly BagIcon = ShoppingBag;
  protected readonly XIcon = X;
  protected readonly PlusIcon = Plus;
  protected readonly MinusIcon = Minus;
  protected readonly TrashIcon = Trash2;
  protected readonly ArrowIcon = ArrowRight;

  protected onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  protected onClose(): void {
    if (this.cart.drawerOpen()) {
      this.cart.closeDrawer();
    }
  }

  protected goToCheckout(): void {
    this.cart.closeDrawer();
    void this.router.navigate(['/checkout']);
  }
}
