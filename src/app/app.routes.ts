import { Routes } from '@angular/router';
import { adminGuard, authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/events/event-board.component').then((m) => m.EventBoardComponent),
  },
  {
    path: 'profile',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/profile/user-profile.component').then((m) => m.UserProfileComponent),
  },
  {
    path: 'admin',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/admin/admin-board.component').then((m) => m.AdminBoardComponent),
  },
  {
    path: 'payment/return',
    loadComponent: () =>
      import('./features/payment/payment-return.component').then((m) => m.PaymentReturnComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
