import { describe, expect, it } from 'vitest';
import { escapeIcs, fold, toIcs } from './ics';
import type { Appointment } from '../types';

describe('ics export', () => {
  const appt: Appointment = { id: 'a1', title: 'Infusion, room 3', clinic: 'Lakeview', location: '1 Main St; Suite 2', start: '2026-12-22T15:30:00.000Z', durationMin: 90, notes: '', questions: [], status: 'scheduled' };

  it('folds long lines at 75 characters without losing text', () => {
    const long = 'DESCRIPTION:' + 'x'.repeat(200);
    const folded = fold(long);
    expect(folded.split('\r\n').every((l) => l.length <= 75)).toBe(true);
    expect(folded.replace(/\r\n /g, '')).toBe(long);
  });

  it('escapes special characters', () => {
    expect(escapeIcs('a,b;c\\d\ne')).toBe('a\\,b\\;c\\\\d\\ne');
  });

  it('writes a valid event with UTC start and computed end', () => {
    const ics = toIcs([{ appt, description: 'Ride: Jordan' }], new Date('2026-12-20T00:00:00Z'));
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART:20261222T153000Z');
    expect(ics).toContain('DTEND:20261222T170000Z');
    expect(ics).toContain('SUMMARY:Infusion\\, room 3');
    expect(ics).toContain('LOCATION:Lakeview\\, 1 Main St\\; Suite 2');
    expect(ics.endsWith('END:VCALENDAR')).toBe(true);
  });

  it('adds reminders 1 day and 2 hours before, inside the event', () => {
    const ics = toIcs([{ appt, description: '' }]);
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2);
    expect(ics).toContain('TRIGGER:-P1D');
    expect(ics).toContain('TRIGGER:-PT2H');
    expect(ics.indexOf('END:VALARM')).toBeLessThan(ics.indexOf('END:VEVENT'));
  });
});
