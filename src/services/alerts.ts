import type { AppData } from '../types';
import { daysBetween, fromYmd } from '../utils/date';
import { travelNote, type DayForecast } from './weather';
import { ymd } from '../utils/date';
import { isActiveRide, isHomeRide } from './rides';

export interface Alert { id: string; kind: 'appointment' | 'transport' | 'task' | 'weather' | 'reminder'; text: string; link: string }

/**
 * In-app "heads up" items, built from the user's own data and their notification
 * preferences. Purely logistical: upcoming dates, unconfirmed rides, overdue tasks.
 */
export function buildAlerts(data: AppData, forDate: (d: string) => DayForecast | undefined, now = new Date()): Alert[] {
  const n = data.settings.notifications;
  const out: Alert[] = [];
  const upcoming = data.appointments.filter((a) => a.status === 'scheduled' && new Date(a.start) >= now);

  for (const a of upcoming) {
    const days = daysBetween(now, new Date(a.start));
    if (n.appointmentReminders && days <= 1) out.push({ id: `ap-${a.id}`, kind: 'appointment', text: `${a.title} is ${days === 0 ? 'today' : 'tomorrow'}.`, link: `/appointments/${a.id}` });
    if (n.transportReminders && days <= 3) {
      const rides = data.transports.filter((t) => t.appointmentId === a.id && isActiveRide(t));
      if (!rides.some((t) => t.kind === 'primary' && !isHomeRide(t))) out.push({ id: `tr-${a.id}`, kind: 'transport', text: `No ride planned yet for ${a.title}.`, link: `/appointments/${a.id}` });
      else if (rides.some((t) => t.status === 'requested')) out.push({ id: `tq-${a.id}`, kind: 'transport', text: `A ride for ${a.title} is still waiting for confirmation.`, link: `/appointments/${a.id}` });
    }
    if (n.weatherNotes && days <= 7) {
      const f = forDate(ymd(new Date(a.start)));
      const note = f && travelNote(f);
      if (note) {
        const backups = data.transports.filter((t) => t.appointmentId === a.id && t.kind === 'backup' && !isHomeRide(t) && isActiveRide(t));
        // Only a confirmed backup counts as "in place"; a request is reported as still pending.
        const extra = backups.some((t) => t.status === 'confirmed') ? ' Backup ride confirmed.' : backups.length ? ' Backup ride requested, not confirmed yet.' : '';
        out.push({ id: `wx-${a.id}`, kind: 'weather', text: `${a.title}: ${note}${extra}`, link: '/winter' });
      }
    }
  }

  if (n.taskReminders) {
    const overdue = data.tasks.filter((t) => t.status === 'open' && daysBetween(now, fromYmd(t.due)) < 0);
    if (overdue.length) out.push({ id: 'overdue', kind: 'task', text: `${overdue.length} task${overdue.length > 1 ? 's are' : ' is'} past due.`, link: '/care-team' });
    const unassigned = data.tasks.filter((t) => t.status === 'open' && !t.assigneeId);
    if (unassigned.length) out.push({ id: 'unassigned', kind: 'task', text: `${unassigned.length} help request${unassigned.length > 1 ? 's need' : ' needs'} a volunteer.`, link: '/care-team' });
  }

  for (const r of data.reminders) {
    if (r.done) continue;
    const a = data.appointments.find((x) => x.id === r.appointmentId);
    if (!a || a.status !== 'scheduled') continue;
    const days = daysBetween(now, new Date(a.start));
    if (days >= 0 && days <= r.daysBefore) out.push({ id: `rm-${r.id}`, kind: 'reminder', text: r.text, link: '/winter' });
  }
  // Everything lives in one browser; clearing it loses the plan. Nudge once a backup is a week old.
  const b = data.settings.lastBackupAt;
  if (b && daysBetween(new Date(b), now) >= 7) out.push({ id: 'backup', kind: 'reminder', text: `Your last backup was ${daysBetween(new Date(b), now)} days ago. Download a fresh one in Settings.`, link: '/settings' });
  return out;
}
