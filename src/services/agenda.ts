import type { AppData } from '../types';
import { addDays, startOfDay, ymd } from '../utils/date';
import { isActiveRide, isHomeRide, rideName } from './rides';

export interface AgendaItem {
  kind: 'appointment' | 'ride' | 'task';
  id: string;
  time: string | null; // ISO for timed items; tasks have no time
  title: string;
  detail: string;
  appointmentId: string | null;
  needsAttention: boolean; // unconfirmed ride, unassigned task
}
export interface AgendaDay { date: string; items: AgendaItem[] }

/**
 * Day-by-day list of appointments, rides and open tasks. With `personId`, only what that
 * caregiver is doing (their rides and tasks, plus the appointments those belong to).
 */
export function buildAgenda(data: AppData, from: Date, days: number, personId: string | null, name: (id: string | null) => string): AgendaDay[] {
  const start = startOfDay(from);
  const out: AgendaDay[] = Array.from({ length: days }, (_, i) => ({ date: ymd(addDays(start, i)), items: [] }));
  const byDate = new Map(out.map((d) => [d.date, d.items]));
  const appt = (id: string | null) => data.appointments.find((a) => a.id === id);

  const rides = data.transports.filter((t) => isActiveRide(t) && (!personId || t.driverId === personId));
  const tasks = data.tasks.filter((t) => t.status === 'open' && (!personId || t.assigneeId === personId));
  const mine = new Set(rides.map((t) => t.appointmentId));

  for (const a of data.appointments) {
    if (a.status !== 'scheduled' || (personId && !mine.has(a.id))) continue;
    byDate.get(ymd(a.start))?.push({ kind: 'appointment', id: a.id, time: a.start, title: a.title, detail: [a.clinic, a.location].filter(Boolean).join(' · '), appointmentId: a.id, needsAttention: false });
  }
  for (const t of rides) {
    const who = t.mode === 'caregiver' ? name(t.driverId) : t.driverName || 'Ride';
    const a = appt(t.appointmentId);
    byDate.get(ymd(t.pickupTime))?.push({
      kind: 'ride', id: t.id, time: t.pickupTime, title: `${rideName(t)}: ${who} picks up${t.flexible ? ' (call when ready)' : ''}`,
      detail: `${t.pickupAddress || 'Pickup'}${isHomeRide(t) ? ' → home' : a ? ` → ${a.title}` : ''}${t.status === 'requested' ? ' · not confirmed' : ''}`,
      appointmentId: t.appointmentId, needsAttention: t.status === 'requested',
    });
  }
  for (const t of tasks) {
    byDate.get(t.due)?.push({ kind: 'task', id: t.id, time: null, title: t.title, detail: !t.assigneeId ? 'Needs a volunteer' : t.accepted === false ? `${name(t.assigneeId)} · not accepted yet` : name(t.assigneeId), appointmentId: t.appointmentId, needsAttention: !t.assigneeId || t.accepted === false });
  }
  // Timed items in order, then tasks.
  for (const d of out) d.items.sort((x, y) => (x.time ?? '\uffff').localeCompare(y.time ?? '\uffff'));
  return out;
}

/** The agenda as plain text for a message, skipping empty days. */
export function agendaToText(days: AgendaDay[], heading: string, time: (iso: string) => string, dayName: (date: string) => string): string {
  const lines = [heading];
  for (const d of days.filter((x) => x.items.length)) {
    lines.push('', dayName(d.date));
    for (const i of d.items) lines.push(`  ${i.time ? time(i.time) : 'Due'}: ${i.title}${i.detail ? ` (${i.detail})` : ''}`);
  }
  if (lines.length === 1) lines.push('', 'Nothing planned for you this week. Thank you!');
  return lines.join('\n');
}
