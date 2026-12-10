import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-event-board',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="space-y-6" aria-label="Cartelera de eventos">
      <div class="animate-fade-up flex items-center justify-between mb-4 pt-2">
        <h2 class="text-lg md:text-xl font-black uppercase tracking-wider text-white flex items-center gap-2">
          <span class="w-2 h-5 bg-violet-500 rounded-xs inline-block"></span>
          <span>Cartelera de Eventos</span>
        </h2>
      </div>
    </section>
  `,
})
export class EventBoardComponent {}
