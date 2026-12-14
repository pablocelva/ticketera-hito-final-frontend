import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'Ticketera · Cartelera de Eventos Independientes',
    loadComponent: () =>
      import('./features/events/event-board.component').then((m) => m.EventBoardComponent),
  },
  {
    path: 'checkout',
    title: 'Ticketera · Finalizar Compra',
    loadComponent: () =>
      import('./features/checkout/checkout.component').then((m) => m.CheckoutComponent),
  },
  {
    path: 'profile',
    title: 'Ticketera · Mis Entradas',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/user-profile.component').then((m) => m.UserProfileComponent),
  },
  {
    path: 'admin',
    title: 'Ticketera · Panel de Administración',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-board.component').then((m) => m.AdminBoardComponent),
  },
  {
    path: 'payment/return',
    title: 'Ticketera · Confirmación de Pago',
    loadComponent: () =>
      import('./features/payment/payment-return.component').then((m) => m.PaymentReturnComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
