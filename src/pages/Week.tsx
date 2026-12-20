import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Car, ListTodo, Square, Volume2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useEditor } from '../components/Editors';
import { useWeather } from '../hooks/useWeather';
import { WeatherChip } from '../components/shared';
import { PageHeader, Segmented } from '../components/ui';
import { buildAgenda, type AgendaDay, type AgendaItem } from '../services/agenda';
import { fmtTime, fromYmd, relDay } from '../utils/date';

const DAYS = 7;
const ICON = { appointment: CalendarDays, ride: Car, task: ListTodo };
const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** One list for the coming week: appointments, pickups and open tasks, day by day. */
export function Week() {
  const { data, me, personName } = useStore();
  const edit = useEditor();
  const navigate = useNavigate();
  const weather = useWeather();
  const s = data.settings;
  const [view, setView] = useState<'all' | 'mine'>(me.role === 'caregiver' ? 'mine' : 'all');
  const [speaking, setSpeaking] = useState<string | null>(null);
  const days = buildAgenda(data, new Date(), DAYS, view === 'mine' ? me.id : null, personName);

  useEffect(() => () => { if (canSpeak) speechSynthesis.cancel(); }, []); // stop talking when leaving the page
  // Switching "Viewing as" shows that person's own week by default.
  useEffect(() => setView(me.role === 'caregiver' ? 'mine' : 'all'), [me.id, me.role]);

  const dayLabel = (date: string) => {
    const r = relDay(fromYmd(date));
    const long = fromYmd(date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    return r === 'Today' || r === 'Tomorrow' ? `${r}, ${long}` : long;
  };

  function speak(day: AgendaDay) {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    if (speaking === day.date) { setSpeaking(null); return; }
    const timed = day.items.filter((i) => i.time);
    const untimed = day.items.filter((i) => !i.time);
    const parts = [`Here is the plan for ${dayLabel(day.date)}.`];
    if (!day.items.length) parts.push('Nothing is planned.');
    for (const i of timed) parts.push(`At ${fmtTime(i.time!, s)}: ${i.title}. ${i.detail.replace(/→/g, 'to').replace(/\s*·\s*/g, ', ')}.`);
    if (untimed.length) parts.push(`Also due: ${untimed.map((i) => `${i.title}, ${i.detail}`).join('; ')}.`);
    const u = new SpeechSynthesisUtterance(parts.join(' '));
    u.rate = 0.95; // a little slower, easier to follow
    u.onend = u.onerror = () => setSpeaking(null);
    setSpeaking(day.date);
    speechSynthesis.speak(u);
  }

  function openItem(i: AgendaItem) {
    if (i.kind === 'appointment') navigate(`/appointments/${i.id}`);
    if (i.kind === 'ride') { const t = data.transports.find((x) => x.id === i.id); if (t) edit({ type: 'transport', initial: t }); }
    if (i.kind === 'task') { const t = data.tasks.find((x) => x.id === i.id); if (t) edit({ type: 'task', initial: t }); }
  }

  const total = days.reduce((n, d) => n + d.items.length, 0);

  return (
    <div>
      <PageHeader eyebrow="The next 7 days" title="This week">
        <Segmented label="Show" value={view} onChange={setView} options={[{ value: 'all', label: 'Everything' }, { value: 'mine', label: me.role === 'patient' ? 'Mine' : `${me.name.split(' ')[0]}'s` }]} />
      </PageHeader>
      {view === 'mine' && me.role === 'patient' && <p className="mb-4 text-sm text-ink-soft">The patient isn't assigned rides or tasks, so "Mine" is empty. Switch "Viewing as" to a caregiver to see their week.</p>}
      {total === 0 && view === 'all' && <p className="mb-4 text-sm text-ink-soft">Nothing planned for the next 7 days.</p>}

      <ol className="space-y-5">
        {days.map((day) => {
          const f = weather.forDate(day.date);
          return (
            <li key={day.date} className="card rise p-5" aria-labelledby={`d-${day.date}`}>
              <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${day.items.length ? 'mb-3' : ''}`}>
                <h2 id={`d-${day.date}`} className="text-lg">{dayLabel(day.date)}</h2>
                {f && <WeatherChip day={f} />}
                {!day.items.length && <span className="text-sm text-ink-faint">· Nothing planned</span>}
                {canSpeak && (
                  <button onClick={() => speak(day)} className="btn-ghost ml-auto px-2 py-1 text-sm" aria-pressed={speaking === day.date}>
                    {speaking === day.date ? <><Square size={14} aria-hidden /> Stop</> : <><Volume2 size={15} aria-hidden /> Read aloud</>}
                  </button>
                )}
              </div>
              {day.items.length > 0 && (
                <ul className="divide-y divide-line/70">
                  {day.items.map((i) => {
                    const Icon = ICON[i.kind];
                    return (
                      <li key={i.kind + i.id}>
                        <button onClick={() => openItem(i)} className="flex w-full items-start gap-3 py-2.5 text-left hover:bg-mist/60">
                          <span className="w-16 shrink-0 pt-0.5 text-sm tabular-nums text-ink-soft">{i.time ? fmtTime(i.time, s) : 'Due'}</span>
                          <Icon size={16} className={`mt-0.5 shrink-0 ${i.kind === 'appointment' ? 'text-teal-deep' : 'text-ink-faint'}`} aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className={`block text-sm ${i.kind === 'appointment' ? 'font-semibold' : ''}`}>{i.title}</span>
                            <span className={`block text-xs ${i.needsAttention ? 'font-medium text-amber' : 'text-ink-faint'}`}>{i.detail}</span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
