import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-admin-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-6" aria-label="Panel de administración">
      <h2 class="text-lg md:text-xl font-black uppercase tracking-wider text-white">
        Panel de Administración
      </h2>
    </section>
  `,
})
export class AdminBoardComponent {}
