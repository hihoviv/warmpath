import { describe, expect, it } from 'vitest';
import { parseBackup } from './storage';
import { buildDemoData } from '../data/demo';

describe('parseBackup', () => {
  it('accepts a real export and round-trips it', () => {
    const data = buildDemoData();
    expect(parseBackup(JSON.stringify(data)).appointments).toEqual(data.appointments);
  });

  it('rejects files that are not WarmPath backups', () => {
    expect(() => parseBackup('not json')).toThrow('not valid JSON');
    expect(() => parseBackup('{"hello":1}')).toThrow('not a WarmPath backup');
    const broken = { ...buildDemoData(), tasks: [{ title: 'no id' }] };
    expect(() => parseBackup(JSON.stringify(broken))).toThrow('"tasks"');
    const noPatient = { ...buildDemoData(), people: [] };
    expect(() => parseBackup(JSON.stringify(noPatient))).toThrow('no patient');
  });
});
