import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ArrowLeft, Compass, LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-labelledby="not-found-title"
      class="animate-fade-up max-w-lg mx-auto my-12 rounded-2xl bg-zinc-950 border border-zinc-800 p-8 text-center space-y-4 shadow-2xl"
    >
      <div class="inline-flex p-4 rounded-full bg-violet-950/70 border border-violet-800/80">
        <lucide-icon [img]="CompassIcon" class="w-10 h-10 text-violet-400" aria-hidden="true" />
      </div>
      <p class="text-xs font-black uppercase tracking-widest text-fuchsia-400">Error 404</p>
      <h2 id="not-found-title" class="text-2xl font-black uppercase tracking-tight text-white">
        Página no encontrada
      </h2>
      <p class="text-xs text-zinc-400 max-w-sm mx-auto">
        La ruta que buscas no existe o fue movida. Vuelve a la cartelera para explorar los próximos shows.
      </p>
      <a
        routerLink="/"
        class="inline-flex items-center gap-2 mt-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider transition-colors"
      >
        <lucide-icon [img]="BackIcon" class="w-4 h-4" aria-hidden="true" />
        <span>Volver a la cartelera</span>
      </a>
    </section>
  `,
})
export class NotFoundComponent {
  protected readonly CompassIcon = Compass;
  protected readonly BackIcon = ArrowLeft;
}
