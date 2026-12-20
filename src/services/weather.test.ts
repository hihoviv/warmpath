import { describe, expect, it } from 'vitest';
import { observedAt } from './weather';

describe('observedAt', () => {
  it('turns the API local time and offset into a UTC time', () => {
    expect(observedAt('2026-12-20T14:15', -21600)).toBe('2026-12-20T20:15:00.000Z'); // Central time, UTC-6
  });
  it('returns null for missing or broken values', () => {
    expect(observedAt(undefined, 0)).toBeNull();
    expect(observedAt('nonsense', 0)).toBeNull();
  });
});
