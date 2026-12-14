import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { AlertCircle, CheckCircle2, Info, LucideAngularModule, X } from 'lucide-angular';
import { ToastService, type ToastKind } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  imports: [LucideAngularModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none"
      aria-live="polite"
      aria-atomic="false"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          [attr.role]="toast.kind === 'error' ? 'alert' : 'status'"
          class="pointer-events-auto animate-fade-up flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-xs font-bold shadow-2xl border backdrop-blur-md"
          [class]="containerClass(toast.kind)"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <lucide-icon [img]="iconFor(toast.kind)" class="w-4 h-4 shrink-0" aria-hidden="true" />
            <span class="truncate">{{ toast.message }}</span>
          </div>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Cerrar notificación"
            class="opacity-70 hover:opacity-100 p-0.5 cursor-pointer shrink-0"
          >
            <lucide-icon [img]="XIcon" class="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);

  protected readonly CheckIcon = CheckCircle2;
  protected readonly ErrorIcon = AlertCircle;
  protected readonly InfoIcon = Info;
  protected readonly XIcon = X;

  protected iconFor(kind: ToastKind) {
    if (kind === 'success') return this.CheckIcon;
    if (kind === 'error') return this.ErrorIcon;
    return this.InfoIcon;
  }

  protected containerClass(kind: ToastKind): string {
    if (kind === 'success') {
      return 'bg-emerald-950/90 border-emerald-700/80 text-emerald-200';
    }
    if (kind === 'error') {
      return 'bg-red-950/90 border-red-800/80 text-red-200';
    }
    return 'bg-zinc-900/95 border-violet-700/70 text-zinc-100';
  }
}
