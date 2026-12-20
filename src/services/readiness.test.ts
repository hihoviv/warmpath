import { describe, expect, it } from 'vitest';
import { readiness } from './readiness';
import { buildDemoData, DEMO_APPT_ID } from '../data/demo';
import { demoForecast } from './weather';

describe('readiness', () => {
  const snowDay = demoForecast().daily[3]; // heavy snow in the demo forecast
  const setup = () => { const d = buildDemoData(); return { d, appt: d.appointments.find((a) => a.id === DEMO_APPT_ID)! }; };
  const state = (items: ReturnType<typeof readiness>, label: string) => items.find((i) => i.label === label)?.state;

  it('asks for a backup ride only when winter weather is forecast', () => {
    const { d, appt } = setup();
    expect(readiness(d, appt).map((i) => i.label)).not.toContain('Backup ride for winter weather');
    const items = readiness(d, appt, snowDay);
    expect(state(items, 'Backup ride for winter weather')).toBe('missing');
    expect(state(items, 'Ride there confirmed')).toBe('done');
    expect(state(items, 'Prep checklist done')).toBe('missing');
  });

  it('a requested ride is only "waiting", never done; a declined one is missing', () => {
    const { d, appt } = setup();
    const backup = { ...d.transports[0], id: 'b', kind: 'backup' as const, status: 'requested' as const };
    d.transports.push(backup);
    expect(state(readiness(d, appt, snowDay), 'Backup ride for winter weather')).toBe('waiting');
    expect(readiness(d, appt, snowDay).find((i) => i.label === 'Backup ride for winter weather')?.ok).toBe(false);
    d.transports[d.transports.length - 1] = { ...backup, status: 'declined' };
    expect(state(readiness(d, appt, snowDay), 'Backup ride for winter weather')).toBe('missing');
  });

  it('the ride home is tracked separately from the ride there', () => {
    const { d, appt } = setup();
    d.transports = d.transports.filter((t) => t.direction !== 'home');
    expect(state(readiness(d, appt), 'Ride home arranged')).toBe('missing');
    d.transports.push({ ...d.transports[0], id: 'h', direction: 'home', status: 'confirmed' });
    expect(state(readiness(d, appt), 'Ride home arranged')).toBe('done');
  });

  it('"no questions this time" satisfies the questions item', () => {
    const { d, appt } = setup();
    const empty = { ...appt, questions: [] };
    expect(state(readiness(d, empty), 'Questions written down')).toBe('missing');
    expect(state(readiness(d, { ...empty, noQuestions: true }), 'Questions written down')).toBe('done');
  });

  it('is fully ready once everything is arranged and confirmed', () => {
    const { d, appt } = setup();
    d.transports = d.transports.filter((t) => t.direction !== 'home');
    d.transports.push({ ...d.transports[0], id: 'b', kind: 'backup', status: 'confirmed' });
    d.transports.push({ ...d.transports[0], id: 'h', direction: 'home', status: 'confirmed' });
    d.checklists[0].items.forEach((i) => (i.done = true));
    expect(readiness(d, appt, snowDay).every((i) => i.ok)).toBe(true);
  });
});
