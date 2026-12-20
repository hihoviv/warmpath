import type { AppData, Task, Transport } from '../types';
import { addDays, fromYmd, uid, ymd } from '../utils/date';

export type Collection = 'people' | 'appointments' | 'transports' | 'tasks' | 'checklists' | 'templates' | 'reminders';
export type Item<C extends Collection> = AppData[C][number];

/** Insert a record, or replace the one with the same id. Pure: returns new data. */
export function upsertRecord<C extends Collection>(d: AppData, c: C, item: Item<C>): AppData {
  const list = d[c] as Item<C>[];
  const next = list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
  return { ...d, [c]: next };
}

/**
 * Delete a record and keep everything that pointed at it consistent, so nothing is
 * left referring to a record that no longer exists. Pure: returns new data.
 */
export function removeRecord(d: AppData, c: Collection, id: string): AppData {
  const next: AppData = { ...d, [c]: (d[c] as { id: string }[]).filter((x) => x.id !== id) };
  if (c === 'appointments') {
    next.transports = d.transports.filter((t) => t.appointmentId !== id); // a ride for a deleted visit is meaningless
    next.reminders = d.reminders.filter((r) => r.appointmentId !== id);
    next.checklists = d.checklists.map((l) => (l.appointmentId === id ? { ...l, appointmentId: null } : l)); // keep the user's lists
    next.tasks = d.tasks.map((t) => (t.appointmentId === id ? { ...t, appointmentId: null } : t));
  }
  if (c === 'people') {
    next.tasks = d.tasks.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null } : t));
    next.transports = d.transports.map((t) => (t.driverId === id ? { ...t, driverId: null, mode: 'other', driverName: 'Driver needed', status: 'requested' } : t));
  }
  return next;
}

/**
 * The next copy of a repeating task, due one interval after the last due date, skipping
 * ahead past today if the task was finished late. Null if the task doesn't repeat.
 */
export function nextRepeat(task: Task, today: string): Task | null {
  if (!task.repeatDays) return null;
  let due = fromYmd(task.due);
  do due = addDays(due, task.repeatDays); while (ymd(due) < today);
  return { ...task, id: uid(), due: ymd(due), status: 'open', completedAt: null };
}

/**
 * When an appointment moves, its rides move by the same amount. A confirmed ride goes back
 * to "requested": the driver agreed to the old time, not the new one.
 */
export function shiftRides(transports: Transport[], appointmentId: string, deltaMs: number): Transport[] {
  if (!deltaMs) return [];
  return transports
    .filter((t) => t.appointmentId === appointmentId && (t.status === 'requested' || t.status === 'confirmed'))
    .map((t) => ({ ...t, pickupTime: new Date(new Date(t.pickupTime).getTime() + deltaMs).toISOString(), status: 'requested' }));
}
