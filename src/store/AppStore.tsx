import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AppData, Person, Settings } from '../types';
import { loadData, saveData } from '../services/storage';
import { buildDemoData } from '../data/demo';
import { uid } from '../utils/date';
import { removeRecord, upsertRecord, type Collection, type Item } from './records';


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
  /** Replace everything (used by Restore backup). Input must already be validated. */
  replaceData(d: AppData, message: string): void;
  personName(id: string | null): string;
  /** Latest change, shown as a toast. `undoable` is true right after a delete. */
  notice: Notice | null;
  dismissNotice(): void;
  undo(): void;
  /** Show a short message that isn't tied to a data change (e.g. "Copied"). */
  notify(text: string): void;
}

export interface Notice { id: number; text: string; undoable: boolean }

const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1) + '.';

const Ctx = createContext<Store | null>(null);

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(loadData);
  const [saveError, setSaveError] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  // shortcut: one level of undo, only for the most recent delete and only until the next change; upgrade to a history stack if users need more.
  const snapshot = useRef<AppData | null>(null);
  const announce = (text: string | undefined, undoable = false) => text && setNotice({ id: Date.now(), text: sentence(text), undoable });

  useEffect(() => setSaveError(!saveData(data)), [data]);

  const withLog = (d: AppData, text?: string): AppData =>
    text ? { ...d, activity: [{ id: uid(), at: new Date().toISOString(), actorId: d.settings.perspectiveId, text }, ...d.activity].slice(0, 200) } : d;

  const upsert = useCallback(<C extends Collection>(c: C, item: Item<C>, activity?: string) => {
    snapshot.current = null;
    announce(activity);
    setData((d) => withLog(upsertRecord(d, c, item), activity));
  }, []);

  const remove = useCallback((c: Collection, id: string, activity?: string) => {
    announce(activity ?? 'deleted', true);
    setData((d) => {
      snapshot.current = d;
      return withLog(removeRecord(d, c, id), activity);
    });
  }, []);

  const setSettings = useCallback((patch: Partial<Settings>) => setData((d) => ({ ...d, settings: { ...d.settings, ...patch } })), []);

  const undo = useCallback(() => {
    const prev = snapshot.current;
    if (!prev) return;
    snapshot.current = null;
    // Keep current preferences; only the deleted records come back.
    setData((d) => ({ ...prev, settings: d.settings }));
    setNotice({ id: Date.now(), text: 'Restored.', undoable: false });
  }, []);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const replaceData = useCallback((d: AppData, message: string) => { snapshot.current = null; setData(d); setNotice({ id: Date.now(), text: message, undoable: false }); }, []);

  const markVisited = useCallback((step: string) => setData((d) => ((d.guideVisited ?? []).includes(step) ? d : { ...d, guideVisited: [...(d.guideVisited ?? []), step] })), []);

  // Keeps display preferences, but restores what the demo story needs (patient view, guide, demo forecast).
  const resetDemo = useCallback(() => {
    snapshot.current = null;
    setData((d) => {
      const demo = buildDemoData();
      return { ...demo, settings: { ...d.settings, perspectiveId: demo.settings.perspectiveId, showGuide: true, weatherSource: 'demo' } };
    });
    setNotice({ id: Date.now(), text: 'Demo data restored.', undoable: false });
  }, []);

  const value = useMemo<Store>(() => {
    const me = data.people.find((p) => p.id === data.settings.perspectiveId) ?? data.people[0];
    return {
      data, me, saveError, upsert, remove, setSettings, resetDemo, markVisited, notice, dismissNotice, undo, replaceData,
      notify: (text) => setNotice({ id: Date.now(), text, undoable: false }),
      personName: (id) => data.people.find((p) => p.id === id)?.name ?? 'Unassigned',
    };
  }, [data, saveError, upsert, remove, setSettings, resetDemo, markVisited, notice, dismissNotice, undo, replaceData]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside AppStoreProvider');
  return s;
}
