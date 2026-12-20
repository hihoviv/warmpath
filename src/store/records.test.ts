import { describe, expect, it } from 'vitest';
import { removeRecord, upsertRecord } from './records';
import { buildBlankData, buildDemoData, DEMO_APPT_ID } from '../data/demo';
import { parseBackup } from '../services/storage';

describe('record helpers', () => {
  it('upsert inserts new records and replaces existing ones without mutating input', () => {
    const d = buildDemoData();
    const task = { ...d.tasks[0], title: 'Changed' };
    const next = upsertRecord(d, 'tasks', task);
    expect(next.tasks.find((t) => t.id === task.id)?.title).toBe('Changed');
    expect(next.tasks).toHaveLength(d.tasks.length);
    expect(d.tasks[0].title).not.toBe('Changed');
    expect(upsertRecord(d, 'tasks', { ...task, id: 'new' }).tasks).toHaveLength(d.tasks.length + 1);
  });

  it('deleting an appointment removes its rides and reminders but keeps checklists and tasks', () => {
    const next = removeRecord(buildDemoData(), 'appointments', DEMO_APPT_ID);
    expect(next.appointments.some((a) => a.id === DEMO_APPT_ID)).toBe(false);
    expect(next.transports.some((t) => t.appointmentId === DEMO_APPT_ID)).toBe(false);
    expect(next.reminders.some((r) => r.appointmentId === DEMO_APPT_ID)).toBe(false);
    expect(next.checklists.find((l) => l.id === 'cl-infusion')?.appointmentId).toBeNull();
    expect(next.tasks.find((t) => t.id === 'k-2')?.appointmentId).toBeNull();
  });

  it('removing a caregiver unassigns their tasks and flags their rides', () => {
    const next = removeRecord(buildDemoData(), 'people', 'c-jordan');
    expect(next.tasks.some((t) => t.assigneeId === 'c-jordan')).toBe(false);
    const ride = next.transports.find((t) => t.id === 't-1')!;
    expect(ride).toMatchObject({ driverId: null, driverName: 'Driver needed', status: 'requested' });
  });

  it('a blank workspace is valid data with only the patient and templates', () => {
    const blank = buildBlankData(buildDemoData().settings);
    expect(blank.people).toHaveLength(1);
    expect(blank.appointments).toEqual([]);
    expect(blank.templates.length).toBeGreaterThan(0);
    expect(() => parseBackup(JSON.stringify(blank))).not.toThrow();
  });
});
