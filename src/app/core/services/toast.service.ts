import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  message: string;
  kind: ToastKind;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly _toasts = signal<ToastMessage[]>([]);

  readonly toasts = this._toasts.asReadonly();

  show(message: string, kind: ToastKind = 'info', durationMs = 3500): number {
    const id = this.nextId++;
    this._toasts.update((list) => [...list, { id, message, kind }]);
    if (durationMs > 0) {
      setTimeout(() => this.dismiss(id), durationMs);
    }
    return id;
  }

  success(message: string, durationMs = 3500): number {
    return this.show(message, 'success', durationMs);
  }

  error(message: string, durationMs = 4500): number {
    return this.show(message, 'error', durationMs);
  }

  info(message: string, durationMs = 3500): number {
    return this.show(message, 'info', durationMs);
  }

  dismiss(id: number): void {
    this._toasts.update((list) => list.filter((t) => t.id !== id));
  }
}
