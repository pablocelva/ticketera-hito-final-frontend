import { describe, expect, it } from 'vitest';
import { isPositiveInteger, isValidEmail, isWithinRange } from './validation.utils';

describe('validation.utils', () => {
  it('validates email addresses', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('invalid-email')).toBe(false);
    expect(isValidEmail('user@')).toBe(false);
  });

  it('validates positive integers from strings', () => {
    expect(isPositiveInteger('5')).toBe(true);
    expect(isPositiveInteger('0')).toBe(false);
    expect(isPositiveInteger('-3')).toBe(false);
    expect(isPositiveInteger('2.5')).toBe(false);
    expect(isPositiveInteger('   ')).toBe(false);
  });

  it('validates numeric ranges inclusively', () => {
    expect(isWithinRange(5, 1, 10)).toBe(true);
    expect(isWithinRange(1, 1, 10)).toBe(true);
    expect(isWithinRange(11, 1, 10)).toBe(false);
  });
});
