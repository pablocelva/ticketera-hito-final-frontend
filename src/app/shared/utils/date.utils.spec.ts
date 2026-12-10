import { describe, expect, it, vi } from 'vitest';
import { formatDate, parseEventDate } from './date.utils';

describe('date.utils', () => {
  describe('formatDate', () => {
    it('formats a valid Date in Spanish', () => {
      const formatted = formatDate(new Date(2026, 4, 15));
      expect(formatted).toContain('15');
      expect(formatted).toContain('2026');
    });

    it('returns fallback for undefined or invalid Date', () => {
      expect(formatDate(undefined)).toBe('Fecha por confirmar');
      expect(formatDate(new Date('invalid'))).toBe('Fecha por confirmar');
    });

    it('returns fallback if toLocaleDateString throws', () => {
      const date = new Date(2026, 4, 15);
      vi.spyOn(date, 'toLocaleDateString').mockImplementation(() => {
        throw new Error('locale error');
      });
      expect(formatDate(date)).toBe('Fecha por confirmar');
    });
  });

  describe('parseEventDate', () => {
    it('returns the same Date instance when valid', () => {
      const d = new Date(2026, 0, 10);
      expect(parseEventDate(d)).toBe(d);
    });

    it('parses ISO date strings', () => {
      const parsed = parseEventDate('2026-06-20T20:00:00Z');
      expect(parsed.getUTCFullYear()).toBe(2026);
      expect(parsed.getUTCMonth()).toBe(5);
    });

    it('parses DD-MM-YYYY strings', () => {
      const parsed = parseEventDate('25-12-2026');
      expect(parsed.getFullYear()).toBe(2026);
      expect(parsed.getMonth()).toBe(11);
      expect(parsed.getDate()).toBe(25);
    });

    it('returns current Date for invalid or empty inputs', () => {
      expect(parseEventDate('')).toBeInstanceOf(Date);
      expect(parseEventDate('not-a-date')).toBeInstanceOf(Date);
      expect(parseEventDate(null)).toBeInstanceOf(Date);
    });
  });
});
