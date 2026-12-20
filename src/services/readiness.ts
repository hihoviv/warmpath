import type { AppData, Appointment } from '../types';
import { travelNote, type DayForecast } from './weather';

export interface ReadinessItem { label: string; ok: boolean }

/**
 * Logistics-only "is everything arranged?" list for one appointment. A backup ride is
 * only asked for when the forecast shows winter weather that day.
 */
export function readiness(data: AppData, appt: Appointment, forecast?: DayForecast): ReadinessItem[] {
  const rides = data.transports.filter((t) => t.appointmentId === appt.id && t.status !== 'cancelled');
  const checklist = data.checklists.find((c) => c.appointmentId === appt.id);
  const items: ReadinessItem[] = [
    { label: 'Ride confirmed', ok: rides.some((t) => t.kind === 'primary' && t.status === 'confirmed') },
  ];
  if (forecast && travelNote(forecast)) items.push({ label: 'Backup ride for winter weather', ok: rides.some((t) => t.kind === 'backup') });
  items.push(
    { label: 'Prep checklist done', ok: !!checklist && checklist.items.length > 0 && checklist.items.every((i) => i.done) },
    { label: 'Questions written down', ok: appt.questions.length > 0 },
  );
  return items;
}
