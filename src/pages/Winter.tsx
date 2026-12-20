import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CloudOff, CloudSnow, RefreshCw, ShieldCheck, Snowflake, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store/AppStore';
import { useEditor } from '../components/Editors';
import { useWeather } from '../hooks/useWeather';
import { describe, snow, temp, travelNote, wind } from '../services/weather';
import { Empty, PageHeader, Progress, Section, Segmented } from '../components/ui';
import { TaskRow, TransportLine, WeatherChip, WeatherIcon } from '../components/shared';
import { addDays, daysBetween, fmtDate, fmtTime, fromYmd, relDay, uid, ymd } from '../utils/date';
import { isActiveRide, isHomeRide } from '../services/rides';

export function Winter() {
  const { data, setSettings } = useStore();
  const open = useEditor();
  const weather = useWeather();
  const s = data.settings;
  const f = weather.forecast;

  const upcoming = data.appointments.filter((a) => a.status === 'scheduled' && new Date(a.start) >= addDays(new Date(), -1)).sort((a, b) => a.start.localeCompare(b.start));
  const backups = data.transports.filter((t) => t.kind === 'backup' && !isHomeRide(t) && isActiveRide(t) && upcoming.some((a) => a.id === t.appointmentId));
  const withoutBackup = upcoming.filter((a) => !backups.some((b) => b.appointmentId === a.id));
  const soonTasks = data.tasks.filter((t) => t.status === 'open' && daysBetween(new Date(), fromYmd(t.due)) <= 7).sort((a, b) => a.due.localeCompare(b.due));
  const lists = data.checklists.filter((c) => upcoming.some((a) => a.id === c.appointmentId));

  const chartData = f?.daily.slice(0, 7).map((d) => ({
    day: fromYmd(d.date).toLocaleDateString('en-US', { weekday: 'short' }),
    snow: Number((s.tempUnit === 'F' ? d.snowCm / 2.54 : d.snowCm).toFixed(1)),
  }));

  return (
    <div>
      <PageHeader eyebrow="Winter planning center" title="Plan around the weather">
        <Link to="/storm-plan" className="btn-secondary"><CloudSnow size={16} /> Printable storm plan</Link>
        <Segmented label="Weather source" value={s.weatherSource} onChange={(v) => setSettings({ weatherSource: v })} options={[{ value: 'live', label: 'Live weather' }, { value: 'demo', label: 'Demo weather' }]} />
      </PageHeader>

      <div className="mb-5 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        <span className={`chip ${weather.demo ? 'bg-amber-wash text-amber' : 'bg-teal-wash text-teal-deep'}`}>{weather.demo ? 'Simulated demo forecast' : 'Live · Open-Meteo'}</span>
        <span>{s.location.name}</span>
        {f && !weather.demo && <span className="text-ink-faint">· updated {relDay(f.fetchedAt).toLowerCase()} {fmtTime(f.fetchedAt, s)}</span>}
        {!weather.demo && <button className="btn-ghost px-2 py-1 text-xs" onClick={weather.retry} aria-label="Refresh weather"><RefreshCw size={13} /> Refresh</button>}
        <Link to="/settings" className="text-xs underline decoration-line underline-offset-2 hover:text-ink">Change location</Link>
        <span className="basis-full text-xs text-ink-faint">One forecast for {s.location.name.split(',')[0]}. Conditions near a clinic in another town may be different, so check its local forecast too.</span>
      </div>

      {weather.loading && (
        <div className="card mb-5 grid gap-3 p-6 sm:grid-cols-7" aria-busy="true" aria-label="Loading forecast">
          {Array.from({ length: 7 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded bg-mist" />)}
        </div>
      )}

      {weather.error && (
        <div role="alert" className="card mb-5 flex flex-wrap items-center gap-4 p-6">
          <CloudOff size={28} className="text-ink-faint" aria-hidden />
          <div className="flex-1">
            <p className="font-medium">We couldn't reach the live weather service.</p>
            <p className="text-sm text-ink-soft">{weather.error}. You can try again, or switch to clearly labeled demo data to keep planning.</p>
          </div>
          <button className="btn-secondary" onClick={weather.retry}>Try again</button>
          <button className="btn-primary" onClick={() => setSettings({ weatherSource: 'demo' })}>Use demo weather</button>
        </div>
      )}

      {f && (
        <section aria-label="Forecast" className="card rise mb-5 overflow-hidden">
          <div className="grid xl:grid-cols-[17rem_1fr]">
            <div className="border-b border-line bg-gradient-to-br from-frost to-card p-6 xl:border-b-0 xl:border-r">
              <p className="eyebrow">Right now</p>
              <div className="mt-3 flex items-center gap-3">
                <WeatherIcon code={f.current.code} size={44} className="text-teal-deep" />
                <p className="display text-5xl font-light">{temp(f.current.tempC, s.tempUnit)}</p>
              </div>
              <p className="mt-2 text-ink-soft">{describe(f.current.code)}</p>
              <p className="text-sm text-ink-faint">Wind {wind(f.current.windKmh, s.tempUnit)}</p>
            </div>
            <ol className="grid grid-cols-4 sm:grid-cols-7">
              {f.daily.slice(0, 7).map((d, _i, week) => {
                const hasAppt = upcoming.some((a) => ymd(a.start) === d.date);
                // Temperature range bar, scaled to the whole week (like a weather app).
                const lo = Math.min(...week.map((x) => x.minC)), hi = Math.max(...week.map((x) => x.maxC)), span = hi - lo || 1;
                return (
                  <li key={d.date} className={`relative border-b border-r border-line/70 p-4 text-center ${hasAppt ? 'bg-teal-wash/50' : d.snowCm >= 5 ? 'bg-frost/70' : ''}`}>
                    <p className="text-sm font-medium">{fromYmd(d.date).toLocaleDateString('en-US', { weekday: 'short' })}</p>
                    <p className="text-xs text-ink-faint">{fromYmd(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                    <WeatherIcon code={d.code} size={28} className="mx-auto my-2 text-teal-deep" />
                    <p className="text-sm"><span className="font-medium">{temp(d.maxC, s.tempUnit)}</span> <span className="text-ink-faint">{temp(d.minC, s.tempUnit)}</span></p>
                    <div aria-hidden className="relative mx-auto mt-1.5 h-1.5 w-full max-w-[4.5rem] rounded-full bg-mist">
                      <span className="absolute inset-y-0 rounded-full bg-gradient-to-r from-[#6f9fd8] to-[#e5a85a]" style={{ left: `${((d.minC - lo) / span) * 100}%`, right: `${((hi - d.maxC) / span) * 100}%` }} />
                    </div>
                    <p className="mt-0.5 text-xs text-ink-soft">{describe(d.code)}</p>
                    {d.snowCm > 0 && <p className={`mx-auto mt-1.5 w-fit rounded-full px-2 py-0.5 text-[0.7rem] font-medium ${d.snowCm >= 5 ? 'bg-[#5B7DB1] text-white' : 'bg-frost text-ink-soft'}`}>{snow(d.snowCm, s.tempUnit)}</p>}
                    {hasAppt && <p className="mx-auto mt-1.5 w-fit rounded-full bg-teal-wash px-2 py-0.5 text-[0.7rem] font-semibold text-teal-deep">Visit</p>}
                  </li>
                );
              })}
            </ol>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Section title="Appointments and the forecast" className="xl:col-span-2">
          {upcoming.length === 0 ? <Empty icon={<Snowflake size={18} />} title="No upcoming appointments" /> : (
            <ul className="divide-y divide-line/70">
              {upcoming.slice(0, 6).map((a) => {
                const d = weather.forDate(ymd(a.start));
                const note = d && travelNote(d);
                const hasBackup = backups.some((b) => b.appointmentId === a.id);
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                    <div className="min-w-0 flex-1">
                      <Link to={`/appointments/${a.id}`} className="font-medium hover:underline">{a.title}</Link>
                      <p className="text-sm text-ink-soft">{fmtDate(a.start, s)} · {fmtTime(a.start, s)} · {relDay(a.start)}</p>
                      {note && <p className="mt-1 text-sm text-ink">{note}</p>}
                      {!d && f && <p className="mt-1 text-xs text-ink-faint">Beyond the forecast range.</p>}
                    </div>
                    <WeatherChip day={d} />
                    {hasBackup ? <span className="chip bg-teal-wash text-teal-deep"><ShieldCheck size={12} /> Backup ready</span> : (
                      <button className="btn-secondary py-1.5 text-xs" onClick={() => open({ type: 'transport', defaults: { appointmentId: a.id, kind: 'backup', mode: 'rideshare' } })}>Add backup ride</button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title={`Snowfall, next 7 days (${s.tempUnit === 'F' ? 'in' : 'cm'})`}>
          {chartData ? (
            <div className="h-48" role="img" aria-label={`Snowfall forecast: ${chartData.map((c) => `${c.day} ${c.snow}`).join(', ')}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--ink-faint)' }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--ink-faint)' }} allowDecimals />
                  <Tooltip cursor={{ fill: 'var(--mist)' }} contentStyle={{ borderRadius: 6, border: '1px solid var(--line)', fontSize: 13, background: 'var(--card)', color: 'var(--ink)' }} />
                  <Bar dataKey="snow" name="Snow" fill="var(--teal)" radius={[3, 3, 0, 0]} isAnimationActive={!s.reducedMotion} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="text-sm text-ink-faint">Forecast unavailable.</p>}
        </Section>

        <Section title="Backup transportation plans" className="xl:col-span-2">
          {backups.length > 0 && <div className="divide-y divide-line/70">{backups.map((t) => <TransportLine key={t.id} t={t} />)}</div>}
          {withoutBackup.length > 0 && (
            <div className={backups.length ? 'mt-4 border-t border-line pt-4' : ''}>
              <p className="mb-2 text-sm text-ink-soft">Appointments without a backup ride:</p>
              <ul className="flex flex-wrap gap-2">
                {withoutBackup.map((a) => (
                  <li key={a.id}><button className="btn-secondary py-1.5 text-sm" onClick={() => open({ type: 'transport', defaults: { appointmentId: a.id, kind: 'backup', mode: 'rideshare' } })}>+ {a.title}, {fromYmd(ymd(a.start)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</button></li>
                ))}
              </ul>
            </div>
          )}
          {upcoming.length === 0 && <Empty icon={<ShieldCheck size={18} />} title="Nothing to plan yet" />}
        </Section>

        <Reminders />

        <Section title="Preparation checklists" className="xl:col-span-1">
          {lists.length ? (
            <ul className="space-y-4">
              {lists.map((l) => {
                const appt = data.appointments.find((a) => a.id === l.appointmentId)!;
                const done = l.items.filter((i) => i.done).length;
                return (
                  <li key={l.id}>
                    <Link to={`/appointments/${appt.id}`} className="mb-1.5 flex justify-between text-sm hover:underline"><span className="font-medium">{appt.title}</span><span className="text-ink-faint">{done}/{l.items.length}</span></Link>
                    <Progress value={l.items.length ? done / l.items.length : 0} label={`${appt.title} checklist`} />
                  </li>
                );
              })}
            </ul>
          ) : <Empty icon={<Snowflake size={18} />} title="No checklists attached"><Link to="/checklists" className="underline">Manage checklists</Link></Empty>}
        </Section>

        <Section title="Logistics due this week" className="xl:col-span-2">
          {soonTasks.length ? <ul className="divide-y divide-line/70">{soonTasks.map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <Empty icon={<Snowflake size={18} />} title="Nothing due in the next 7 days" />}
        </Section>
      </div>
      <p className="mt-6 text-xs text-ink-faint">WarmPath shows weather to help plan travel and errands. It does not assess health risks or give medical advice. Follow your care team's guidance about appointments.</p>
    </div>
  );
}

function Reminders() {
  const { data, upsert, remove } = useStore();
  const upcoming = data.appointments.filter((a) => a.status === 'scheduled').sort((a, b) => a.start.localeCompare(b.start));
  const [text, setText] = useState('');
  const [appointmentId, setAppointmentId] = useState(upcoming[0]?.id ?? '');
  const [daysBefore, setDaysBefore] = useState(1);
  const [error, setError] = useState('');

  function add(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return setError('Write what you want to be reminded about.');
    if (!appointmentId) return setError('Choose an appointment.');
    setError('');
    upsert('reminders', { id: uid(), text: text.trim(), appointmentId, daysBefore, done: false }, 'added a transportation reminder');
    setText('');
  }

  return (
    <Section title="Transportation reminders">
      <ul className="mb-4 space-y-2">
        {data.reminders.length === 0 && <li className="text-sm text-ink-faint">No reminders yet.</li>}
        {data.reminders.map((r) => {
          const a = data.appointments.find((x) => x.id === r.appointmentId);
          return (
            <li key={r.id} className="group flex items-start gap-2.5">
              <input type="checkbox" id={`rem-${r.id}`} checked={r.done} onChange={() => upsert('reminders', { ...r, done: !r.done })} className="mt-0.5 h-4 w-4 accent-[var(--teal)]" />
              <label htmlFor={`rem-${r.id}`} className="flex-1 text-sm">
                <span className={r.done ? 'text-ink-faint line-through' : ''}>{r.text}</span>
                <span className="block text-xs text-ink-faint">{r.daysBefore === 0 ? 'Day of' : `${r.daysBefore} day${r.daysBefore > 1 ? 's' : ''} before`} {a?.title ?? 'a deleted appointment'}</span>
              </label>
              <button className="btn-ghost px-1 py-0.5 opacity-60 group-hover:opacity-100" onClick={() => remove('reminders', r.id)} aria-label={`Delete reminder ${r.text}`}><Trash2 size={14} /></button>
            </li>
          );
        })}
      </ul>
      <form onSubmit={add} className="space-y-2 border-t border-line pt-4" noValidate>
        <label htmlFor="rem-text" className="label flex items-center gap-1.5"><Bell size={14} aria-hidden /> New reminder</label>
        <input id="rem-text" className="field" placeholder="e.g. Confirm backup driver" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex gap-2">
          <label htmlFor="rem-appt" className="sr-only">Appointment</label>
          <select id="rem-appt" className="field" value={appointmentId} onChange={(e) => setAppointmentId(e.target.value)}>
            <option value="">Appointment…</option>
            {upcoming.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
          <label htmlFor="rem-days" className="sr-only">When</label>
          <select id="rem-days" className="field w-36" value={daysBefore} onChange={(e) => setDaysBefore(Number(e.target.value))}>
            {[0, 1, 2, 3, 5, 7].map((n) => <option key={n} value={n}>{n === 0 ? 'Day of' : `${n}d before`}</option>)}
          </select>
        </div>
        {error && <p className="text-xs font-medium text-danger" role="alert">{error}</p>}
        <button className="btn-secondary w-full">Add reminder</button>
      </form>
      <p className="mt-3 text-xs text-ink-faint">Reminders appear in the dashboard's Heads up panel when their day arrives. WarmPath does not send phone or email notifications.</p>
    </Section>
  );
}
