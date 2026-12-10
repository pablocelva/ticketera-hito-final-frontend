import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { LucideAngularModule, RotateCcw, Search } from 'lucide-angular';
import { EventStatus } from '../../../core/models';
import {
  EMPTY_EVENT_FILTER,
  EVENT_STATUS_LABELS,
  SORT_OPTIONS,
  type EventFilter,
  type SortCriterion,
} from '../../../shared/utils/event-filter.utils';

@Component({
  selector: 'app-event-toolbar',
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      aria-label="Filtros de eventos"
      class="animate-fade-up rounded-xl bg-zinc-950/90 border border-zinc-800 p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
    >
      <div class="md:col-span-4 space-y-1">
        <label for="filter-query" class="block text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
          Buscar evento o artista
        </label>
        <div class="relative">
          <lucide-icon
            [img]="SearchIcon"
            class="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="filter-query"
            type="search"
            [value]="filter().query"
            (input)="onQueryChange($event)"
            placeholder="Ej: Jazz, Funk..."
            class="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-violet-600"
          />
        </div>
      </div>

      <div class="md:col-span-3 space-y-1">
        <label for="filter-city" class="block text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
          Ciudad
        </label>
        <select
          id="filter-city"
          [value]="filter().city"
          (change)="onCityChange($event)"
          class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-600"
        >
          <option value="all">Todas las ciudades</option>
          @for (city of cities(); track city) {
            <option [value]="city">{{ city }}</option>
          }
        </select>
      </div>

      <div class="md:col-span-2 space-y-1">
        <label for="filter-status" class="block text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
          Estado
        </label>
        <select
          id="filter-status"
          [value]="filter().status"
          (change)="onStatusChange($event)"
          class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-600"
        >
          <option value="all">Todos</option>
          @for (st of statuses(); track st) {
            <option [value]="st">{{ statusLabels[st] }}</option>
          }
        </select>
      </div>

      <div class="md:col-span-2 space-y-1">
        <label for="filter-sort" class="block text-[10px] font-extrabold uppercase tracking-widest text-zinc-400">
          Ordenar por
        </label>
        <select
          id="filter-sort"
          [value]="filter().sort"
          (change)="onSortChange($event)"
          class="w-full bg-zinc-900 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-violet-600"
        >
          @for (opt of sortOptions; track opt.value) {
            <option [value]="opt.value">{{ opt.label }}</option>
          }
        </select>
      </div>

      <div class="md:col-span-1">
        <button
          type="button"
          (click)="onReset()"
          title="Limpiar filtros"
          aria-label="Limpiar filtros"
          class="w-full inline-flex items-center justify-center py-2 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer"
        >
          <lucide-icon [img]="ResetIcon" class="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </section>
  `,
})
export class EventToolbarComponent {
  readonly filter = input.required<EventFilter>();
  readonly cities = input<string[]>([]);
  readonly statuses = input<EventStatus[]>([]);
  readonly filterChange = output<EventFilter>();

  protected readonly SearchIcon = Search;
  protected readonly ResetIcon = RotateCcw;
  protected readonly statusLabels = EVENT_STATUS_LABELS;
  protected readonly sortOptions = SORT_OPTIONS;

  protected onQueryChange(event: globalThis.Event): void {
    const query = (event.target as HTMLInputElement).value;
    this.filterChange.emit({ ...this.filter(), query });
  }

  protected onCityChange(event: globalThis.Event): void {
    const city = (event.target as HTMLSelectElement).value;
    this.filterChange.emit({ ...this.filter(), city });
  }

  protected onStatusChange(event: globalThis.Event): void {
    const status = (event.target as HTMLSelectElement).value as EventStatus | 'all';
    this.filterChange.emit({ ...this.filter(), status });
  }

  protected onSortChange(event: globalThis.Event): void {
    const sort = (event.target as HTMLSelectElement).value as SortCriterion;
    this.filterChange.emit({ ...this.filter(), sort });
  }

  protected onReset(): void {
    this.filterChange.emit({ ...EMPTY_EVENT_FILTER });
  }
}
