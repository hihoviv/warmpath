import type { Person } from '../types';

/** Is the time (ISO) inside one of the person's weekly availability slots? Slots are local time. */
export function isAvailableAt(person: Pick<Person, 'availability'>, iso: string): boolean {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return false;
  const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return person.availability.some((s) => s.day === d.getDay() && s.start <= hhmm && hhmm < s.end);
}
