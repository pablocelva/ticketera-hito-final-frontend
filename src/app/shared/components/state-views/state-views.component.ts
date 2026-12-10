import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { AlertTriangle, LucideAngularModule, RefreshCw, SearchX } from 'lucide-angular';

@Component({
  selector: 'app-state-view',
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="animate-fade-up rounded-xl bg-zinc-900/70 border border-zinc-800 p-8 text-center space-y-3"
      [attr.role]="kind() === 'error' ? 'alert' : 'status'"
      aria-live="polite"
    >
      <div class="inline-flex items-center justify-center w-12 h-12 rounded-full bg-zinc-800/80 border border-zinc-700 mx-auto">
        @if (kind() === 'error') {
          <lucide-icon [img]="AlertIcon" class="w-6 h-6 text-red-400" aria-hidden="true" />
        } @else {
          <lucide-icon [img]="EmptyIcon" class="w-6 h-6 text-violet-400" aria-hidden="true" />
        }
      </div>
      <h3 class="text-base font-black uppercase tracking-wider text-white">{{ title() }}</h3>
      <p class="text-xs text-zinc-400 max-w-md mx-auto">{{ message() }}</p>
      @if (actionLabel()) {
        <button
          type="button"
          (click)="action.emit()"
          class="inline-flex items-center gap-2 mt-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
        >
          <lucide-icon [img]="RefreshIcon" class="w-3.5 h-3.5" aria-hidden="true" />
          <span>{{ actionLabel() }}</span>
        </button>
      }
    </div>
  `,
})
export class StateViewComponent {
  readonly kind = input<'empty' | 'error'>('empty');
  readonly title = input.required<string>();
  readonly message = input.required<string>();
  readonly actionLabel = input<string | null>(null);
  readonly action = output<void>();

  protected readonly AlertIcon = AlertTriangle;
  protected readonly EmptyIcon = SearchX;
  protected readonly RefreshIcon = RefreshCw;
}
