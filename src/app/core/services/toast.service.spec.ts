import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('adds, auto-dismisses, and manually dismisses toasts', () => {
    const id1 = service.success('Guardado', 1000);
    const id2 = service.error('Error', 0);
    service.info('Info', 0);

    expect(service.toasts()).toHaveLength(3);
    expect(service.toasts()[0].kind).toBe('success');

    vi.advanceTimersByTime(1000);
    expect(service.toasts().some((t) => t.id === id1)).toBe(false);

    service.dismiss(id2);
    expect(service.toasts()).toHaveLength(1);
  });
});
