import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, CalendarPlus, Car, CornerDownLeft, ListPlus, ListTodo, Search, User, type LucideIcon } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useEditor } from './Editors';
import { Modal } from './ui';
import { fmtDate } from '../utils/date';

interface Result { id: string; label: string; hint: string; icon: ReactNode; group: string; run: () => void }

/** Any part of the app can open search with this. */
export const openSearch = () => window.dispatchEvent(new Event('warmpath:search'));

/** Ctrl/⌘+K or "/" search across pages, appointments, tasks and people, plus quick actions. */
export function QuickSearch({ pages }: { pages: { to: string; label: string; icon: LucideIcon }[] }) {
  const { data } = useStore();
  const edit = useEditor();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const show = () => { setQ(''); setActive(0); setOpen(true); };
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, select, [contenteditable]');
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing && !document.querySelector('dialog[open]'))) { e.preventDefault(); show(); }
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('warmpath:search', show);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('warmpath:search', show); };
  }, []);

  const close = () => setOpen(false);
  const go = (fn: () => void) => () => { close(); fn(); };
  const s = data.settings;

  const all: Result[] = [
    { id: 'a-appt', group: 'Actions', label: 'Add appointment', hint: 'new', icon: <CalendarPlus size={16} />, run: go(() => edit({ type: 'appointment' })) },
    { id: 'a-task', group: 'Actions', label: 'Add task', hint: 'new help request', icon: <ListPlus size={16} />, run: go(() => edit({ type: 'task' })) },
    { id: 'a-ride', group: 'Actions', label: 'Request a ride', hint: 'new transportation', icon: <Car size={16} />, run: go(() => edit({ type: 'transport' })) },
    ...pages.map((p) => ({ id: `p-${p.to}`, group: 'Pages', label: p.label, hint: 'page', icon: <p.icon size={16} />, run: go(() => navigate(p.to)) })),
    ...[...data.appointments].sort((a, b) => a.start.localeCompare(b.start)).map((a) => ({
      id: `ap-${a.id}`, group: 'Appointments', label: a.title, hint: `${fmtDate(a.start, s)}${a.clinic ? ` · ${a.clinic}` : ''}${a.status !== 'scheduled' ? ` · ${a.status}` : ''}`,
      icon: <CalendarDays size={16} />, run: go(() => navigate(`/appointments/${a.id}`)),
    })),
    ...data.tasks.map((t) => ({
      id: `t-${t.id}`, group: 'Tasks', label: t.title, hint: `${t.status === 'done' ? 'done' : `due ${fmtDate(t.due, s)}`}`,
      icon: <ListTodo size={16} />, run: go(() => edit({ type: 'task', initial: t })),
    })),
    ...data.people.map((p) => ({
      id: `pe-${p.id}`, group: 'People', label: p.name, hint: `${p.role === 'patient' ? 'patient' : p.relation}${p.phone ? ` · ${p.phone}` : ''}`,
      icon: <User size={16} />, run: go(() => navigate(p.role === 'patient' ? '/settings' : '/care-team')),
    })),
  ];

  // Every word typed must appear somewhere in the label or hint.
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const results = (words.length
    ? all.filter((r) => words.every((w) => `${r.label} ${r.hint}`.toLowerCase().includes(w)))
    : all.filter((r) => r.group === 'Actions' || r.group === 'Pages')
  ).slice(0, 12);
  const sel = Math.min(active, Math.max(results.length - 1, 0));

  function submit(e: FormEvent) { e.preventDefault(); results[sel]?.run(); }
  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((sel + 1) % results.length); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((sel - 1 + results.length) % results.length); }
  }

  return (
    <Modal open={open} onClose={close} title="Search">
      <form onSubmit={submit}>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
          <input
            className="field pl-9" value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} onKeyDown={onKeyDown}
            placeholder="Appointments, tasks, people, pages…" aria-label="Search WarmPath"
            role="combobox" aria-expanded aria-controls="qs-list" aria-activedescendant={results[sel] ? `qs-${results[sel].id}` : undefined} autoComplete="off"
          />
        </div>
      </form>
      <ul id="qs-list" role="listbox" aria-label="Results" className="-mx-2 mt-3 max-h-[50vh] overflow-y-auto">
        {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-ink-faint">No matches for "{q}"</li>}
        {results.map((r, i) => (
          <li key={r.id}>
            {(i === 0 || results[i - 1].group !== r.group) && <p className="eyebrow px-3 pb-1 pt-3" aria-hidden>{r.group}</p>}
            <div
              id={`qs-${r.id}`} role="option" aria-selected={i === sel}
              onClick={r.run} onMouseMove={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-md px-3 py-2 ${i === sel ? 'bg-mist' : ''}`}
            >
              <span className="text-ink-soft">{r.icon}</span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm">{r.label}</span><span className="block truncate text-xs text-ink-faint">{r.hint}</span></span>
              {i === sel && <CornerDownLeft size={14} className="text-ink-faint" aria-hidden />}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-ink-faint">↑ ↓ to move · Enter to open · Esc to close</p>
    </Modal>
  );
}
