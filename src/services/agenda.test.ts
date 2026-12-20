import { describe, expect, it } from 'vitest';
import { buildAgenda } from './agenda';
import { buildDemoData, DEMO_APPT_ID } from '../data/demo';

const d = buildDemoData();
const name = (id: string | null) => d.people.find((p) => p.id === id)?.name ?? 'Unassigned';

describe('agenda', () => {
  it('puts the ride before the appointment it leads to, and tasks after timed items', () => {
    const days = buildAgenda(d, new Date(), 7, null, name);
    expect(days).toHaveLength(7);
    const infusionDay = days.find((x) => x.items.some((i) => i.id === DEMO_APPT_ID))!;
    const kinds = infusionDay.items.map((i) => i.kind);
    expect(kinds.indexOf('ride')).toBeLessThan(kinds.indexOf('appointment'));
    for (const day of days) {
      const firstTask = day.items.findIndex((i) => i.kind === 'task');
      if (firstTask >= 0) expect(day.items.slice(firstTask).every((i) => i.kind === 'task')).toBe(true);
    }
  });

  it("a caregiver's view shows only their rides, their tasks, and the appointments they drive to", () => {
    const days = buildAgenda(d, new Date(), 14, 'c-jordan', name);
    const items = days.flatMap((x) => x.items);
    expect(items.some((i) => i.id === DEMO_APPT_ID)).toBe(true); // Jordan drives to the infusion
    const jordanRides = new Set(d.transports.filter((t) => t.driverId === 'c-jordan').map((t) => t.id));
    expect(items.filter((i) => i.kind === 'ride').every((i) => jordanRides.has(i.id))).toBe(true);
    const jordanTasks = new Set(d.tasks.filter((t) => t.assigneeId === 'c-jordan').map((t) => t.id));
    expect(items.filter((i) => i.kind === 'task').every((i) => jordanTasks.has(i.id))).toBe(true);
  });
});
