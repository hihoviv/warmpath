import type { AppData } from '../types';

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
