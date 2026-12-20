import { describe, expect, it } from 'vitest';
import { repeatStarts } from './date';

describe('repeatStarts', () => {
  it('spaces visits by whole weeks and keeps the local time, even across daylight saving', () => {
    const first = new Date(2027, 2, 1, 9, 30); // early March; DST starts mid-March in the US
    const starts = repeatStarts(first.toISOString(), 3, 4).map((s) => new Date(s));
    expect(starts).toHaveLength(4);
    expect(starts.map((d) => [d.getHours(), d.getMinutes()])).toEqual([[9, 30], [9, 30], [9, 30], [9, 30]]);
    expect(starts.map((d) => d.getDay())).toEqual([1, 1, 1, 1]);
    expect(starts[1].getDate()).toBe(22);
  });
});
