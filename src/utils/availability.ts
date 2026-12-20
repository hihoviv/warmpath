import type { Person } from '../types';

/** Is the time (ISO) inside one of the person's weekly availability slots? Slots are local time. */
export function isAvailableAt(person: Pick<Person, 'availability'>, iso: string): boolean {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return false;
  const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return person.availability.some((s) => s.day === d.getDay() && s.start <= hhmm && hhmm < s.end);
}

const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/** Is the person usually free for the whole span (same day, inside one availability slot)? */
export function isAvailableBetween(person: Pick<Person, 'availability'>, startIso: string, endIso: string): boolean {
  const a = new Date(startIso), b = new Date(endIso);
  if (isNaN(a.getTime()) || isNaN(b.getTime()) || a.toDateString() !== b.toDateString()) return false;
  return person.availability.some((s) => s.day === a.getDay() && s.start <= hhmm(a) && hhmm(b) <= s.end);
}

const HOME_TRIP_MIN = 45; // shortcut: assumed drive time for a ride home; upgrade if real travel times are added

/** The span a driver is busy: pickup until drop-off at the appointment, or pickup plus the drive home. */
export function tripWindow(pickupIso: string, direction: 'there' | 'home' | undefined, apptStartIso?: string): { start: string; end: string } {
  const end = direction === 'home' || !apptStartIso
    ? new Date(new Date(pickupIso).getTime() + HOME_TRIP_MIN * 60000).toISOString()
    : apptStartIso;
  return { start: pickupIso, end: end < pickupIso ? pickupIso : end };
}

export const overlaps = (x: { start: string; end: string }, y: { start: string; end: string }) => x.start < y.end && y.start < x.end;
