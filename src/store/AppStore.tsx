import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppData, Person, Settings } from '../types';
import { loadData, saveData } from '../services/storage';
import { buildDemoData } from '../data/demo';
import { uid } from '../utils/date';

type Collection = 'people' | 'appointments' | 'transports' | 'tasks' | 'checklists' | 'templates' | 'reminders';
type Item<C extends Collection> = AppData[C][number];

interface Store {
  data: AppData;
  me: Person;
  saveError: boolean;
  /** Insert or replace by id. Optional activity text is logged as the current perspective. */
  upsert<C extends Collection>(c: C, item: Item<C>, activity?: string): void;
  remove(c: Collection, id: string, activity?: string): void;
  setSettings(patch: Partial<Settings>): void;
  resetDemo(): void;
  markVisited(step: string): void;
  personName(id: string | null): string;
}

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => setSaveError(!saveData(data)), [data]);

  const withLog = (d: AppData, text?: string): AppData =>
    text ? { ...d, activity: [{ id: uid(), at: new Date().toISOString(), actorId: d.settings.perspectiveId, text }, ...d.activity].slice(0, 200) } : d;

  const upsert = useCallback(<C extends Collection>(c: C, item: Item<C>, activity?: string) => {
    setData((d) => {
      const list = d[c] as Item<C>[];
      const exists = list.some((x) => x.id === item.id);
      const next = exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
      return withLog({ ...d, [c]: next }, activity);
    });
  }, []);

  const remove = useCallback((c: Collection, id: string, activity?: string) => {
    setData((d) => {
      const next: AppData = { ...d, [c]: (d[c] as { id: string }[]).filter((x) => x.id !== id) };
      // Keep references consistent when an appointment or person disappears.
      if (c === 'appointments') {
        next.transports = d.transports.filter((t) => t.appointmentId !== id);
        next.checklists = d.checklists.map((l) => (l.appointmentId === id ? { ...l, appointmentId: null } : l));
        next.tasks = d.tasks.map((t) => (t.appointmentId === id ? { ...t, appointmentId: null } : t));
        next.reminders = d.reminders.filter((r) => r.appointmentId !== id);
      }
      if (c === 'people') {
        next.tasks = d.tasks.map((t) => (t.assigneeId === id ? { ...t, assigneeId: null } : t));
        next.transports = d.transports.map((t) => (t.driverId === id ? { ...t, driverId: null, mode: 'other', driverName: 'Unassigned' } : t));
      }
      return withLog(next, activity);
    });
  }, []);

  const setSettings = useCallback((patch: Partial<Settings>) => setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })), []);

  const markVisited = useCallback((step: string) => setData((d) => ((d.guideVisited ?? []).includes(step) ? d : { ...d, guideVisited: [...(d.guideVisited ?? []), step] })), []);

  const resetDemo = useCallback(() => setData((d) => ({ ...buildDemoData(), settings: { ...buildDemoData().settings, ...d.settings, perspectiveId: buildDemoData().settings.perspectiveId, showGuide: true } })), []);

  const value = useMemo<Store>(() => {
    const me = data.people.find((p) => p.id === data.settings.perspectiveId) ?? data.people[0];
    return {
      data, me, saveError, upsert, remove, setSettings, resetDemo, markVisited,
      personName: (id) => data.people.find((p) => p.id === id)?.name ?? 'Unassigned',
    };
  }, [data, saveError, upsert, remove, setSettings, resetDemo, markVisited]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside AppStoreProvider');
  return s;
}
