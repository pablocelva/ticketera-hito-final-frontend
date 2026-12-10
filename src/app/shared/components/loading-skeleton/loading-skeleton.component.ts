import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-loading-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
      role="status"
      aria-live="polite"
      aria-label="Cargando eventos"
    >
      @for (item of items(); track item) {
        <div class="rounded-xl bg-zinc-900/80 border border-zinc-800 overflow-hidden animate-pulse">
          <div class="h-44 bg-zinc-800"></div>
          <div class="p-4 space-y-3">
            <div class="h-4 bg-zinc-800 rounded w-3/4"></div>
            <div class="h-3 bg-zinc-800 rounded w-1/2"></div>
            <div class="h-3 bg-zinc-800 rounded w-2/3"></div>
            <div class="h-9 bg-zinc-800 rounded-lg w-full mt-4"></div>
          </div>
        </div>
      }
      <span class="sr-only">Cargando eventos...</span>
    </div>
  `,
})
export class LoadingSkeletonComponent {
  readonly count = input<number>(6);
  protected items(): number[] {
    return Array.from({ length: this.count() }, (_, i) => i);
  }
}
