import { describe, expect, it } from 'vitest';
import { EventDatePipe } from './event-date.pipe';

describe('EventDatePipe', () => {
  const pipe = new EventDatePipe();

  it('formats dates and handles undefined', () => {
    expect(pipe.transform(new Date(2026, 4, 15))).toContain('2026');
    expect(pipe.transform(undefined)).toBe('Fecha por confirmar');
  });
});
