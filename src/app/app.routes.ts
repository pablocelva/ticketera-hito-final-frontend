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
    path: 'events/:slug',
    title: 'Ticketera · Detalle del Evento',
    loadComponent: () =>
      import('./features/events/event-detail.component').then((m) => m.EventDetailComponent),
  },
  {
    path: 'checkout',
    title: 'Ticketera · Finalizar Compra',
    loadComponent: () =>
      import('./features/checkout/checkout.component').then((m) => m.CheckoutComponent),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'upcoming',
      },
      {
        path: 'upcoming',
        title: 'Ticketera · Mis Entradas (Próximos)',
        data: { tab: 'upcoming' },
        loadComponent: () =>
          import('./features/profile/user-profile.component').then((m) => m.UserProfileComponent),
      },
      {
        path: 'past',
        title: 'Ticketera · Mis Entradas (Pasados)',
        data: { tab: 'past' },
        loadComponent: () =>
          import('./features/profile/user-profile.component').then((m) => m.UserProfileComponent),
      },
    ],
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
    title: 'Ticketera · Página no encontrada',
    loadComponent: () =>
      import('./shared/components/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
