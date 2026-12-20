import type { AppData } from '../types';
import { buildDemoData, defaultSettings } from '../data/demo';

// Persistence boundary. Everything else talks to the store, and only this file knows
// about localStorage, so swapping in a real backend means replacing load/save here.
const KEY = 'warmpath:data:v1';

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppData;
      // Merge settings so new preference keys get defaults after an upgrade.
      return { ...parsed, settings: { ...defaultSettings, ...parsed.settings, widgets: { ...defaultSettings.widgets, ...parsed.settings?.widgets }, notifications: { ...defaultSettings.notifications, ...parsed.settings?.notifications } } };
    }
  } catch {
    // Corrupt storage: fall through to fresh demo data rather than crashing.
  }
  return buildDemoData();
}

export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false; // quota exceeded or storage disabled (private mode)
  }
}

/**
 * Validate a backup file before it replaces the user's data. The file comes from outside
 * the app, so check its shape instead of trusting it.
 */
export function parseBackup(text: string): AppData {
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('This file is not valid JSON.'); }
  const d = raw as Partial<AppData>;
  if (!d || typeof d !== 'object' || d.version !== 1) throw new Error('This is not a WarmPath backup file.');
  const lists = ['people', 'appointments', 'transports', 'tasks', 'checklists', 'templates', 'reminders', 'activity'] as const;
  for (const k of lists) {
    if (!Array.isArray(d[k]) || !(d[k] as unknown[]).every((x) => x && typeof x === 'object' && typeof (x as { id?: unknown }).id === 'string')) {
      throw new Error(`The backup's "${k}" section is missing or damaged.`);
    }
  }
  if (!d.people!.some((p) => p.role === 'patient')) throw new Error('The backup has no patient profile.');
  if (d.appointments!.some((a) => isNaN(new Date(a.start).getTime()))) throw new Error('The backup contains an appointment with an invalid date.');
  return { ...d, guideVisited: Array.isArray(d.guideVisited) ? d.guideVisited : [], settings: { ...defaultSettings, ...d.settings, widgets: { ...defaultSettings.widgets, ...d.settings?.widgets }, notifications: { ...defaultSettings.notifications, ...d.settings?.notifications } } } as AppData;
}
