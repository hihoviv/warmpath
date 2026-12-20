import { describe, expect, it } from 'vitest';
import { buildAlerts } from './alerts';
import { buildDemoData, DEMO_APPT_ID } from '../data/demo';
import { demoForecast } from './weather';

describe('heads-up alerts', () => {
  const f = demoForecast();
  const forDate = (d: string) => f.daily.find((x) => x.date === d);

  it('flags the demo snowstorm, and only calls a backup confirmed once it is', () => {
    const data = buildDemoData();
    const text = () => buildAlerts(data, forDate).find((a) => a.id === `wx-${DEMO_APPT_ID}`)?.text;
    expect(text()).not.toContain('Backup ride');
    data.transports.push({ ...data.transports[0], id: 'b', kind: 'backup', status: 'requested' });
    expect(text()).toContain('requested, not confirmed yet'); // a request is not a plan
    data.transports[data.transports.length - 1].status = 'confirmed';
    expect(text()).toContain('Backup ride confirmed');
    data.transports[data.transports.length - 1].status = 'declined';
    expect(text()).not.toContain('Backup ride'); // driver unavailable: back to nothing arranged
  });

  it('respects notification preferences', () => {
    const data = buildDemoData();
    data.settings.notifications = { appointmentReminders: false, transportReminders: false, taskReminders: false, weatherNotes: false };
    data.reminders = [];
    expect(buildAlerts(data, forDate)).toEqual([]);
  });

  it('reports open help requests', () => {
    expect(buildAlerts(buildDemoData(), forDate).some((a) => a.id === 'unassigned')).toBe(true);
  });
});
