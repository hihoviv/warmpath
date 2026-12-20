import { describe, expect, it } from 'vitest';
import { impact } from './impact';
import { buildDemoData, DEMO_APPT_ID } from '../data/demo';
import { demoForecast } from './weather';

const f = demoForecast();
const forDate = (d: string) => f.daily.find((x) => x.date === d);

describe('impact', () => {
  it('counts the demo scenario', () => {
    const d = buildDemoData();
    const { stats, helpers } = impact(d, new Date(), forDate);
    const byLabel = Object.fromEntries(stats.map((s) => [s.label, s]));
    expect(byLabel['Winter-weather days with a confirmed backup'].done).toBe(0);
    expect(byLabel['Winter-weather days with a confirmed backup'].total).toBeGreaterThanOrEqual(1); // includes the snowstorm infusion
    expect(byLabel['Help requests with a volunteer'].done).toBeLessThan(byLabel['Help requests with a volunteer'].total); // k-3 is unassigned
    expect(helpers).toBeGreaterThan(0);
  });

  it('only a confirmed backup ride fills the winter count', () => {
    const d = buildDemoData();
    const primary = d.transports.find((t) => t.appointmentId === DEMO_APPT_ID)!;
    d.transports.push({ ...primary, id: 'b', kind: 'backup', status: 'requested' });
    expect(impact(d, new Date(), forDate).stats[1].done).toBe(0); // requested is not arranged
    d.transports[d.transports.length - 1].status = 'confirmed';
    expect(impact(d, new Date(), forDate).stats[1].done).toBe(1);
  });

  it('ignores appointments outside the next 30 days and cancelled rides', () => {
    const d = buildDemoData();
    d.transports.forEach((t) => (t.status = 'cancelled'));
    const far = new Date(); far.setDate(far.getDate() + 60);
    d.appointments.push({ ...d.appointments[0], id: 'far', start: far.toISOString() });
    const { stats, helpers } = impact(d, new Date(), forDate);
    expect(stats[0].done).toBe(0);
    expect(stats[0].total).toBe(d.appointments.filter((a) => a.status === 'scheduled' && a.id !== 'far' && new Date(a.start) >= new Date()).length);
    expect(helpers).toBe(new Set(d.tasks.filter((t) => t.assigneeId).map((t) => t.assigneeId)).size);
  });

  it('a task waiting to be accepted does not count as having a volunteer', () => {
    const d = buildDemoData();
    const help = () => impact(d, new Date(), forDate).stats[2].done;
    const before = help();
    const pending = d.tasks.find((t) => t.accepted === false)!;
    expect(pending).toBeTruthy();
    pending.accepted = true;
    expect(help()).toBe(before + 1);
  });
});
