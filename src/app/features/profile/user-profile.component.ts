import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-user-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-6" aria-label="Mis entradas">
      <h2 class="text-lg md:text-xl font-black uppercase tracking-wider text-white">
        Mis Entradas
      </h2>
    </section>
  `,
})
export class UserProfileComponent {}
