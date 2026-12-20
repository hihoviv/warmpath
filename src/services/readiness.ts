import type { AppData, Appointment, Transport } from '../types';
import { travelNote, type DayForecast } from './weather';
import { isActiveRide, isHomeRide } from './rides';

/** done = arranged; waiting = asked but not confirmed yet; missing = nothing arranged. */
export type ReadinessState = 'done' | 'waiting' | 'missing';
export interface ReadinessItem { label: string; state: ReadinessState; ok: boolean }

const item = (label: string, state: ReadinessState): ReadinessItem => ({ label, state, ok: state === 'done' });
// A requested ride is only "waiting": it must never count as arranged until the driver confirms.
const rideState = (rides: Transport[]): ReadinessState =>
  rides.some((t) => t.status === 'confirmed') ? 'done' : rides.some((t) => t.status === 'requested') ? 'waiting' : 'missing';

/**
 * Logistics-only "is everything arranged?" list for one appointment. A backup ride is
 * only asked for when the forecast shows winter weather that day.
 */
export function readiness(data: AppData, appt: Appointment, forecast?: DayForecast): ReadinessItem[] {
  const rides = data.transports.filter((t) => t.appointmentId === appt.id && isActiveRide(t));
  const there = rides.filter((t) => !isHomeRide(t));
  const checklist = data.checklists.find((c) => c.appointmentId === appt.id);
  const items = [
    item('Ride there confirmed', rideState(there.filter((t) => t.kind === 'primary'))),
    item('Ride home arranged', rideState(rides.filter(isHomeRide))),
  ];
  if (forecast && travelNote(forecast)) items.push(item('Backup ride for winter weather', rideState(there.filter((t) => t.kind === 'backup'))));
  items.push(
    item('Prep checklist done', checklist && checklist.items.length > 0 && checklist.items.every((i) => i.done) ? 'done' : 'missing'),
    item('Questions written down', appt.questions.length > 0 || appt.noQuestions ? 'done' : 'missing'),
  );
  return items;
}
