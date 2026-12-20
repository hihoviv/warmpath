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
