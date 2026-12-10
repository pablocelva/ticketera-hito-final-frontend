import { describe, expect, it } from 'vitest';
import { PricePipe } from './price.pipe';

describe('PricePipe', () => {
  const pipe = new PricePipe();

  it('formats prices using CLP formatting', () => {
    expect(pipe.transform(12000)).toContain('12.000');
    expect(pipe.transform(-5)).toBe('$0');
  });
});
