import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LogIn, LogOut, LucideAngularModule, Shield, ShoppingBag, Ticket } from 'lucide-angular';
import { AuthService } from './core/services/auth.service';
import { CartService } from './core/services/cart.service';
import { FooterComponent } from './shared/components/footer/footer.component';
import { AuthModalComponent } from './shared/components/auth-modal/auth-modal.component';
import { CartDrawerComponent } from './shared/components/cart-drawer/cart-drawer.component';
import { ToastContainerComponent } from './shared/components/toast-container/toast-container.component';

@Component({
  selector: 'app-root',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LucideAngularModule,
    FooterComponent,
    AuthModalComponent,
    CartDrawerComponent,
    ToastContainerComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly auth = inject(AuthService);
  protected readonly cart = inject(CartService);
  private readonly router = inject(Router);

  protected readonly authModalOpen = signal(false);

  protected readonly LogInIcon = LogIn;
  protected readonly LogOutIcon = LogOut;
  protected readonly ShieldIcon = Shield;
  protected readonly TicketIcon = Ticket;
  protected readonly BagIcon = ShoppingBag;

  protected openAuthModal(): void {
    this.authModalOpen.set(true);
  }

  protected closeAuthModal(): void {
    this.authModalOpen.set(false);
  }

  protected logout(): void {
    this.auth.logout();
    void this.router.navigate(['/']);
  }
}
