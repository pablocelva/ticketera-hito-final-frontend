import { describe, expect, it, vi } from 'vitest';
import { formatPrice } from './currency.utils';

describe('formatPrice', () => {
  it('formats valid CLP amounts', () => {
    expect(formatPrice(15000)).toContain('15.000');
    expect(formatPrice(0)).toContain('0');
  });

  it('returns $0 for negative or non-finite values', () => {
    expect(formatPrice(-100)).toBe('$0');
    expect(formatPrice(Number.NaN)).toBe('$0');
    expect(formatPrice(Number.POSITIVE_INFINITY)).toBe('$0');
  });

  it('falls back to $<value> if Intl.NumberFormat throws', () => {
    const spy = vi.spyOn(Intl, 'NumberFormat').mockImplementation(() => {
      throw new Error('Intl error');
    });
    expect(formatPrice(5000)).toBe('$5000');
    spy.mockRestore();
  });
});
