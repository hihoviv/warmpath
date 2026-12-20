import { describe, expect, it } from 'vitest';
import { readiness } from './readiness';
import { buildDemoData, DEMO_APPT_ID } from '../data/demo';
import { demoForecast } from './weather';

describe('readiness', () => {
  const snowDay = demoForecast().daily[3]; // heavy snow in the demo forecast

  it('asks for a backup ride only when winter weather is forecast', () => {
    const d = buildDemoData();
    const appt = d.appointments.find((a) => a.id === DEMO_APPT_ID)!;
    expect(readiness(d, appt).map((i) => i.label)).not.toContain('Backup ride for winter weather');
    const items = readiness(d, appt, snowDay);
    expect(items.find((i) => i.label === 'Backup ride for winter weather')?.ok).toBe(false);
    expect(items.find((i) => i.label === 'Ride confirmed')?.ok).toBe(true);
    expect(items.find((i) => i.label === 'Prep checklist done')?.ok).toBe(false);
  });

  it('is fully ready once everything is arranged', () => {
    const d = buildDemoData();
    const appt = d.appointments.find((a) => a.id === DEMO_APPT_ID)!;
    d.transports.push({ ...d.transports[0], id: 'b', kind: 'backup' });
    d.checklists[0].items.forEach((i) => (i.done = true));
    expect(readiness(d, appt, snowDay).every((i) => i.ok)).toBe(true);
  });
});
