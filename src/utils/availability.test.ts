import { describe, expect, it } from 'vitest';
import { isAvailableAt, isAvailableBetween, overlaps, tripWindow } from './availability';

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


describe('whole-trip availability', () => {
  // Wednesday 07:00–12:00
  const p = { availability: [{ day: 3, start: '07:00', end: '12:00' }] };
  const wed = (h: number, m = 0) => new Date(2027, 0, 6, h, m).toISOString(); // Jan 6 2027 is a Wednesday

  it('needs the whole trip inside one slot', () => {
    expect(isAvailableBetween(p, wed(8, 30), wed(9, 30))).toBe(true);
    expect(isAvailableBetween(p, wed(11, 30), wed(12, 15))).toBe(false); // ends after the slot
  });

  it('a ride there lasts until the appointment starts; a ride home lasts 45 minutes', () => {
    expect(tripWindow(wed(8, 30), 'there', wed(9, 30))).toEqual({ start: wed(8, 30), end: wed(9, 30) });
    expect(tripWindow(wed(12, 30), 'home')).toEqual({ start: wed(12, 30), end: wed(13, 15) });
  });

  it('detects overlapping trips', () => {
    expect(overlaps({ start: wed(8), end: wed(9) }, { start: wed(8, 30), end: wed(10) })).toBe(true);
    expect(overlaps({ start: wed(8), end: wed(9) }, { start: wed(9), end: wed(10) })).toBe(false);
  });
});
