import type { AppData } from '../types';
import { readiness } from './readiness';
import { travelNote, type DayForecast } from './weather';
import { ymd } from '../utils/date';
import { isActiveRide, isHomeRide } from './rides';

export interface Stat { label: string; done: number; total: number }

const WINDOW_DAYS = 30;

/** Counts of what is arranged. Plain arithmetic on the user's own data: no scoring or prediction. */
export function impact(data: AppData, now: Date, forDate: (date: string) => DayForecast | undefined): { stats: Stat[]; helpers: number } {
  const end = now.getTime() + WINDOW_DAYS * 86400000;
  const appts = data.appointments.filter((a) => a.status === 'scheduled' && new Date(a.start).getTime() >= now.getTime() && new Date(a.start).getTime() <= end);
  const rides = data.transports.filter((t) => isActiveRide(t));
  // Rides to the appointment only; a requested ride never counts until it is confirmed.
  const rideFor = (id: string, kind: 'primary' | 'backup') => rides.some((t) => t.appointmentId === id && t.kind === kind && !isHomeRide(t) && t.status === 'confirmed');
  const winter = appts.filter((a) => { const f = forDate(ymd(a.start)); return !!f && !!travelNote(f); });

  const helpers = new Set([
    ...rides.filter((t) => t.mode === 'caregiver' && t.driverId).map((t) => t.driverId),
    ...data.tasks.filter((t) => t.assigneeId).map((t) => t.assigneeId),
  ]);
  helpers.delete(data.people.find((p) => p.role === 'patient')?.id ?? null);

  return {
    stats: [
      { label: 'Appointments with a confirmed ride', done: appts.filter((a) => rideFor(a.id, 'primary')).length, total: appts.length },
      { label: 'Winter-weather days with a confirmed backup', done: winter.filter((a) => rideFor(a.id, 'backup')).length, total: winter.length },
      { label: 'Help requests with a volunteer', done: data.tasks.filter((t) => (t.assigneeId && t.accepted !== false) || t.status === 'done').length, total: data.tasks.length },
      { label: 'Appointments fully ready', done: appts.filter((a) => readiness(data, a, forDate(ymd(a.start))).every((i) => i.ok)).length, total: appts.length },
    ],
    helpers: helpers.size,
  };
}
