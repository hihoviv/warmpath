import { describe, expect, it } from 'vitest';
import { isAvailableAt } from './availability';

describe('isAvailableAt', () => {
  const p = { availability: [{ day: 2, start: '07:00', end: '12:00' }] }; // Tuesdays 7–12
  const tue = (h: number, m = 0) => new Date(2026, 11, 22, h, m).toISOString(); // Dec 22 2026 is a Tuesday

  it('matches inside a slot, start inclusive and end exclusive', () => {
    expect(isAvailableAt(p, tue(7))).toBe(true);
    expect(isAvailableAt(p, tue(11, 59))).toBe(true);
    expect(isAvailableAt(p, tue(12))).toBe(false);
    expect(isAvailableAt(p, tue(6, 59))).toBe(false);
  });

  it('rejects other days and invalid input', () => {
    expect(isAvailableAt(p, new Date(2026, 11, 23, 9).toISOString())).toBe(false);
    expect(isAvailableAt(p, 'not a date')).toBe(false);
  });
});
