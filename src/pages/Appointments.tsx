import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarPlus, CheckCircle2, ChevronLeft, ChevronRight, Download, Plus, Search } from 'lucide-react';
import type { Appointment } from '../types';
import { useStore } from '../store/AppStore';
import { useEditor } from '../components/Editors';
import { useWeather } from '../hooks/useWeather';
import { Empty, PageHeader, Segmented } from '../components/ui';
import { ReadinessChip, WeatherChip, WeatherIcon, exportToCalendar } from '../components/shared';
import { readiness } from '../services/readiness';
import { addDays, fmtDate, fmtTime, startOfDay, WEEKDAYS, ymd } from '../utils/date';

type View = 'month' | 'week' | 'list';
type Filter = 'upcoming' | 'past' | 'all';

export function Appointments() {
  const { data, personName } = useStore();
  const open = useEditor();
  const weather = useWeather();
  const [view, setView] = useState<View>(() => (window.innerWidth < 640 ? 'list' : 'month')); // month cells are too small on phones
  const [cursor, setCursor] = useState(startOfDay(new Date()));
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('upcoming');
  const s = data.settings;

  const byDay = useMemo(() => {
    const m = new Map<string, Appointment[]>();
    for (const a of [...data.appointments].sort((x, y) => x.start.localeCompare(y.start))) m.set(ymd(a.start), [...(m.get(ymd(a.start)) ?? []), a]);
    return m;
  }, [data.appointments]);

  const listed = useMemo(() => {
    const q = query.trim().toLowerCase();
    const now = Date.now();
    return data.appointments
      .filter((a) => {
        const isPast = a.status !== 'scheduled' || new Date(a.start).getTime() + a.durationMin * 60000 < now;
        if (filter === 'upcoming' && isPast) return false;
        if (filter === 'past' && !isPast) return false;
        if (!q) return true;
        return [a.title, a.clinic, a.location, a.notes, ...a.questions].some((t) => t.toLowerCase().includes(q));
      })
      .sort((a, b) => (filter === 'past' ? b.start.localeCompare(a.start) : a.start.localeCompare(b.start)));
  }, [data.appointments, query, filter]);

  const shift = (dir: number) => setCursor((c) => (view === 'month' ? new Date(c.getFullYear(), c.getMonth() + dir, 1) : addDays(c, 7 * dir)));
  const weekStart = addDays(cursor, -cursor.getDay());
  const title = view === 'month'
    ? cursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    : `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${addDays(weekStart, 6).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;

  // Opens the form at 10:00 on the chosen day.
  const addOn = (d: Date) => { const x = new Date(d); x.setHours(10, 0, 0, 0); open({ type: 'appointment', defaultStart: x.toISOString() }); };
  const AddButton = ({ d }: { d: Date }) => (
    <button
      onClick={() => addOn(d)}
      className="ml-auto mr-1 rounded p-0.5 text-ink-faint opacity-0 transition-opacity hover:bg-mist hover:text-ink focus:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100"
      aria-label={`Add appointment on ${d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}`}
    >
      <Plus size={14} aria-hidden />
    </button>
  );

  const Pill = ({ a }: { a: Appointment }) => (
    <Link
      to={`/appointments/${a.id}`}
      className={`block truncate rounded-md border-l-[3px] px-1.5 py-1 text-xs transition-colors ${a.status !== 'scheduled' ? 'border-line bg-mist text-ink-faint line-through' : 'border-teal bg-teal-wash font-medium text-teal-deep hover:bg-teal hover:text-white'}`}
      title={`${a.title} at ${fmtTime(a.start, s)}`}
    >
      <span className="hidden font-medium xl:inline">{fmtTime(a.start, s)} </span>{a.title}
    </Link>
  );

  function MonthGrid() {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const gridStart = addDays(first, -first.getDay());
    const cells = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
    const todayKey = ymd(new Date());
    return (
      <div className="card overflow-hidden">
        <div className="grid grid-cols-7 border-b border-line bg-mist/60" aria-hidden>
          {WEEKDAYS.map((d) => <div key={d} className="eyebrow px-2 py-2 text-center">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((d) => {
            const key = ymd(d);
            const appts = byDay.get(key) ?? [];
            const inMonth = d.getMonth() === cursor.getMonth();
            const f = weather.forDate(key);
            return (
              <div key={key} className={`group min-h-[5.5rem] border-b border-r border-line/70 p-1.5 transition-colors hover:bg-frost/40 sm:min-h-[7rem] ${!inMonth ? 'bg-mist/40 text-ink-faint' : key === todayKey ? 'bg-teal-wash/40' : d.getDay() % 6 === 0 ? 'bg-mist/20' : ''}`}>
                <div className="mb-1 flex items-center justify-between">
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs ${key === todayKey ? 'ticket font-semibold text-white' : ''}`} aria-hidden>{d.getDate()}</span>
                  <span className="sr-only">{d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}{appts.length ? `, ${appts.length} appointment${appts.length === 1 ? '' : 's'}` : ''}</span>
                  <AddButton d={d} />
                  {f && <WeatherIcon code={f.code} size={14} className="text-ink-faint" />}
                </div>
                <div className="space-y-1">
                  {appts.slice(0, 2).map((a) => <Pill key={a.id} a={a} />)}
                  {appts.length > 2 && <button className="px-1 text-xs text-ink-soft hover:underline" onClick={() => { setCursor(d); setView('week'); }}>+{appts.length - 2} more</button>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  function WeekGrid() {
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
    return (
      <div className="grid gap-2 md:grid-cols-7">
        {days.map((d) => {
          const key = ymd(d);
          const appts = byDay.get(key) ?? [];
          const f = weather.forDate(key);
          const isToday = key === ymd(new Date());
          return (
            <div key={key} className={`group card min-h-[9rem] p-3 ${isToday ? 'ring-2 ring-teal/40' : ''}`}>
              <div className="mb-2 flex items-baseline justify-between">
                <p className="text-sm"><span className="eyebrow">{WEEKDAYS[d.getDay()]}</span> <span className="display text-lg">{d.getDate()}</span></p>
                <AddButton d={d} />
                {f && <WeatherIcon code={f.code} size={15} className="text-ink-faint" />}
              </div>
              <div className="space-y-1.5">
                {appts.map((a) => (
                  <Link key={a.id} to={`/appointments/${a.id}`} className={`block rounded-md border-l-[3px] px-2 py-1.5 text-xs ${a.status !== 'scheduled' ? 'border-line bg-mist text-ink-faint' : 'border-teal bg-teal-wash/60 hover:bg-teal-wash'}`}>
                    <span className="block font-semibold">{fmtTime(a.start, s)}</span>
                    <span className={a.status !== 'scheduled' ? 'line-through' : ''}>{a.title}</span>
                  </Link>
                ))}
                {appts.length === 0 && <p className="text-xs text-ink-faint">—</p>}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div>
      <PageHeader eyebrow="Appointments" title="Calendar">
        <button
          className="btn-secondary"
          disabled={!data.appointments.some((a) => a.status === 'scheduled')}
          onClick={() => exportToCalendar(data, data.appointments.filter((a) => a.status === 'scheduled'), personName, 'warmpath-appointments.ics')}
          title="Download upcoming appointments as an .ics file for Google, Apple or Outlook Calendar"
        >
          <Download size={16} /> Export to calendar
        </button>
        <button className="btn-primary" onClick={() => open({ type: 'appointment' })}><CalendarPlus size={16} /> Add appointment</button>
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-3">
        <Segmented label="Calendar view" value={view} onChange={setView} options={[{ value: 'month', label: 'Month' }, { value: 'week', label: 'Week' }, { value: 'list', label: 'List' }]} />
        {view !== 'list' ? (
          <div className="flex items-center gap-1">
            <button className="btn-ghost px-2" onClick={() => shift(-1)} aria-label={`Previous ${view}`}><ChevronLeft size={18} /></button>
            <h2 className="min-w-[11rem] text-center font-sans text-base font-semibold" aria-live="polite">{title}</h2>
            <button className="btn-ghost px-2" onClick={() => shift(1)} aria-label={`Next ${view}`}><ChevronRight size={18} /></button>
            <button className="btn-secondary ml-1 py-1.5" onClick={() => setCursor(startOfDay(new Date()))}>Today</button>
          </div>
        ) : (
          <>
            <div className="relative min-w-[14rem] flex-1">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint" aria-hidden />
              <label htmlFor="appt-search" className="sr-only">Search appointments</label>
              <input id="appt-search" type="search" className="field pl-9" placeholder="Search by name, clinic, notes or questions" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <Segmented label="Show" value={filter} onChange={setFilter} options={[{ value: 'upcoming', label: 'Upcoming' }, { value: 'past', label: 'Past' }, { value: 'all', label: 'All' }]} />
          </>
        )}
      </div>

      {view === 'month' && <MonthGrid />}
      {view === 'week' && <WeekGrid />}
      {view === 'list' && (
        <div className="card divide-y divide-line/70">
          {listed.length === 0 && (
            <Empty icon={<Search size={18} />} title={query ? `No appointments match "${query}"` : `No ${filter === 'all' ? '' : filter} appointments`}>
              {query && <button className="btn-ghost mt-2" onClick={() => setQuery('')}>Clear search</button>}
            </Empty>
          )}
          {listed.map((a) => (
            <Link key={a.id} to={`/appointments/${a.id}`} className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 hover:bg-mist/50">
              <div className="w-36 shrink-0">
                <p className="text-sm font-medium">{fmtDate(a.start, s)}</p>
                <p className="text-sm text-ink-soft">{fmtTime(a.start, s)}</p>
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-medium">{a.title}{a.status === 'completed' && <span className="chip bg-mist text-ink-soft"><CheckCircle2 size={12} /> Completed</span>}{a.status === 'cancelled' && <span className="chip bg-mist text-ink-soft">Cancelled</span>}{a.status === 'postponed' && <span className="chip bg-amber-wash text-amber">Postponed: needs a new date</span>}</p>
                <p className="truncate text-sm text-ink-soft">{a.clinic ? `${a.clinic} · ` : ''}{a.location}</p>
              </div>
              <WeatherChip day={weather.forDate(ymd(a.start))} />
              {a.status === 'scheduled' && <ReadinessChip items={readiness(data, a, weather.forDate(ymd(a.start)))} />}
            </Link>
          ))}
        </div>
      )}
      <p className="mt-3 text-xs text-ink-faint">Weather icons appear for dates within the {weather.demo ? 'demo' : 'live 14-day'} forecast range.</p>
    </div>
  );
}
