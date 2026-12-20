import { describe, expect, it } from 'vitest';
import { nextRepeat, removeRecord, shiftRides, upsertRecord } from './records';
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

  it('repeating tasks: next copy is one interval later, skipping past today if finished late', () => {
    const t = { ...buildDemoData().tasks[0], due: '2027-01-04', repeatDays: 7, status: 'done' as const, completedAt: 'x' };
    expect(nextRepeat(t, '2027-01-04')).toMatchObject({ due: '2027-01-11', status: 'open', completedAt: null });
    expect(nextRepeat(t, '2027-01-20')!.due).toBe('2027-01-25'); // finished two weeks late
    expect(nextRepeat(t, '2027-01-04')!.id).not.toBe(t.id);
    expect(nextRepeat({ ...t, repeatDays: undefined }, '2027-01-04')).toBeNull();
  });

  it('moving an appointment moves its rides and asks drivers to reconfirm', () => {
    const d = buildDemoData();
    const hour = 3600000;
    const moved = shiftRides(d.transports, DEMO_APPT_ID, 2 * hour);
    const before = d.transports.filter((t) => t.appointmentId === DEMO_APPT_ID);
    expect(moved).toHaveLength(before.length);
    expect(new Date(moved[0].pickupTime).getTime() - new Date(before[0].pickupTime).getTime()).toBe(2 * hour);
    expect(moved.every((t) => t.status === 'requested')).toBe(true);
    expect(shiftRides(d.transports, DEMO_APPT_ID, 0)).toEqual([]);
  });
});
