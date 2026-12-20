import { describe, expect, it } from 'vitest';
import { buildAlerts } from './alerts';
import { buildDemoData, DEMO_APPT_ID } from '../data/demo';
import { demoForecast } from './weather';

describe('heads-up alerts', () => {
  const f = demoForecast();
  const forDate = (d: string) => f.daily.find((x) => x.date === d);

  it('flags the demo snowstorm and notes when a backup ride exists', () => {
    const data = buildDemoData();
    expect(buildAlerts(data, forDate).find((a) => a.id === `wx-${DEMO_APPT_ID}`)?.text).not.toContain('Backup ride is in place');
    data.transports.push({ ...data.transports[0], id: 'b', kind: 'backup' });
    expect(buildAlerts(data, forDate).find((a) => a.id === `wx-${DEMO_APPT_ID}`)?.text).toContain('Backup ride is in place');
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
