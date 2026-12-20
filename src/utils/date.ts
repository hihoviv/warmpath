import type { Settings } from '../types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Local YYYY-MM-DD (not UTC, so late-evening dates don't slip a day). */
export function ymd(d: Date | string): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

/** Parse YYYY-MM-DD as a local date. */
export function fromYmd(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86400000);
}

/** Value for <input type="datetime-local"> */
export function toLocalInput(iso: string): string {
  const d = new Date(iso);
  return `${ymd(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

type Fmt = Pick<Settings, 'dateFormat' | 'timeFormat'>;

export function fmtDate(d: Date | string, s: Fmt, withWeekday = true): string {
  const x = typeof d === 'string' ? (d.length === 10 ? fromYmd(d) : new Date(d)) : d;
  const wd = withWeekday ? x.toLocaleDateString('en-US', { weekday: 'short' }) + ', ' : '';
  if (s.dateFormat === 'long') return x.toLocaleDateString('en-US', { weekday: withWeekday ? 'long' : undefined, month: 'long', day: 'numeric', year: 'numeric' });
  const dd = String(x.getDate()).padStart(2, '0');
  const mm = String(x.getMonth() + 1).padStart(2, '0');
  return wd + (s.dateFormat === 'DMY' ? `${dd}/${mm}/${x.getFullYear()}` : `${mm}/${dd}/${x.getFullYear()}`);
}

export function fmtTime(d: Date | string, s: Fmt): string {
  const x = typeof d === 'string' ? new Date(d) : d;
  return x.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: s.timeFormat === '12h' });
}

export function relDay(d: Date | string): string {
  const x = typeof d === 'string' ? (d.length === 10 ? fromYmd(d) : new Date(d)) : d;
  const n = daysBetween(new Date(), x);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  return n > 0 ? `In ${n} days` : `${-n} days ago`;
}

/** Start times for a repeating appointment. Adds calendar days, so the local time stays the same across daylight-saving changes. */
export function repeatStarts(startIso: string, everyWeeks: number, count: number): string[] {
  const first = new Date(startIso);
  return Array.from({ length: count }, (_, i) => addDays(first, i * 7 * everyWeeks).toISOString());
}

/** tel:/sms: links open the device's own phone or messaging app; nothing is sent by WarmPath. */
export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;
export const smsHref = (phone: string, body: string) => `sms:${phone.replace(/[^\d+]/g, '')}?body=${encodeURIComponent(body)}`;

export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
