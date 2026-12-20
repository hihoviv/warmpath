import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bell, Eye, CalendarPlus, Car, CheckCircle2, ClipboardList, HandHeart, Clock, ListPlus, MapPin, Snowflake } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useEditor } from '../components/Editors';
import { useWeather } from '../hooks/useWeather';
import { useOnline } from '../hooks/useOnline';
import { buildAlerts } from '../services/alerts';
import { describe, isSnowy, temp, wind, travelNote } from '../services/weather';
import { Avatar, Empty, Section, Segmented } from '../components/ui';
import { ChecklistCard, ReadinessChip, ReadinessList, Snowfall, TaskRow, TransportLine, WeatherChip, WeatherIcon, transportLabel } from '../components/shared';
import { readiness } from '../services/readiness';
import { SimpleToday } from '../components/SimpleToday';
import { HeroScene, dayPeriod } from '../components/HeroScene';
import { impact } from '../services/impact';
import { fmtDate, fmtTime, relDay, ymd } from '../utils/date';
import { isActiveRide, isHomeRide, rideName } from '../services/rides';

// Midnight to 5 AM still counts as evening; "Good morning" at 1 AM feels wrong.
const greeting = () => ({ morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening' })[dayPeriod()];

export function Dashboard() {
  const { data, me, personName, setSettings } = useStore();
  const open = useEditor();
  const weather = useWeather();
  const online = useOnline();
  const { settings } = data;
  const w = settings.widgets;
  const [taskFilter, setTaskFilter] = useState<'all' | 'mine'>(me.role === 'caregiver' ? 'mine' : 'all');
  useEffect(() => setTaskFilter(me.role === 'caregiver' ? 'mine' : 'all'), [me.id, me.role]); // new perspective, its own default

  const now = new Date();
  const upcoming = data.appointments.filter((a) => a.status === 'scheduled' && new Date(a.start).getTime() + a.durationMin * 60000 >= now.getTime()).sort((a, b) => a.start.localeCompare(b.start));
  const next = upcoming[0];
  const nextRides = next ? data.transports.filter((t) => t.appointmentId === next.id && isActiveRide(t)) : [];
  const nextChecklist = next ? data.checklists.find((c) => c.appointmentId === next.id) : undefined;
  const openTasks = data.tasks
    .filter((t) => t.status === 'open' && (taskFilter === 'all' || t.assigneeId === me.id))
    .sort((a, b) => a.due.localeCompare(b.due));
  const rides = data.transports
    .filter((t) => isActiveRide(t) && new Date(t.pickupTime) >= new Date(now.getTime() - 3600000))
    .sort((a, b) => a.pickupTime.localeCompare(b.pickupTime));
  const alerts = buildAlerts(data, weather.forDate);
  const caregivers = data.people.filter((p) => p.role === 'caregiver');
  const today = now.getDay();
  const todayForecast = weather.forDate(ymd(now));

  if (settings.simpleView) return <SimpleToday />;

  return (
    <div>
      <header className={`hero hero-${dayPeriod(now)} rise relative mb-6 overflow-hidden rounded-3xl border border-line/60 px-6 pt-7 shadow-[var(--shadow-card)] md:px-9 md:pt-9`}>
        <HeroScene period={dayPeriod(now)} />
        {todayForecast && isSnowy(todayForecast.code) && <Snowfall />}
        <div className="hero-text relative max-w-2xl">
          <p className="eyebrow mb-2 flex items-center gap-2"><span aria-hidden className="h-px w-6 bg-current" />{fmtDate(now, { ...settings, dateFormat: 'long' })}{todayForecast && <> · {temp(todayForecast.maxC, settings.tempUnit)} {describe(todayForecast.code).toLowerCase()}</>}</p>
          <h1 className="text-[2.2rem] font-normal leading-[1.05] md:text-[3.4rem]">{greeting()}, {me.name.split(' ')[0]}.</h1>
          <p className="hero-soft mt-2 md:text-lg">
            {me.role === 'patient' ? 'Here is what is coming up this winter, and who is helping.' : `You are helping ${data.people.find((p) => p.role === 'patient')?.name.split(' ')[0] ?? 'the patient'}. Here is what needs attention.`}
          </p>
        </div>
        <div className="relative mt-5 flex flex-wrap gap-2" role="group" aria-label="Quick actions">
          <button className="btn-primary" onClick={() => open({ type: 'appointment' })}><CalendarPlus size={16} /> Add appointment</button>
          <button className="btn-secondary" onClick={() => open({ type: 'task' })}><ListPlus size={16} /> Add task</button>
          <button className="btn-secondary" onClick={() => open({ type: 'transport', defaults: next ? { appointmentId: next.id } : undefined })}><Car size={16} /> Request a ride</button>
          <button className="btn-ghost" onClick={() => setSettings({ simpleView: true })} title="Bigger text, only the essentials"><Eye size={16} /> Simple view</button>
        </div>
      </header>

      {alerts.length > 0 && (
        <section aria-label="Heads up" className="rise mb-6 overflow-hidden rounded-2xl border border-line/80 bg-gradient-to-r from-frost to-card/60 px-5 py-4 shadow-[var(--shadow-card)]">
          <h2 className="mb-3 flex items-center gap-2 font-sans text-sm font-semibold"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-card text-teal-deep shadow-sm ring-1 ring-line/70"><Bell size={14} aria-hidden /></span> Heads up <span className="chip bg-card text-ink-soft ring-1 ring-line/70">{alerts.length}</span></h2>
          <ul className="grid gap-x-6 gap-y-1.5 md:grid-cols-2">
            {alerts.map((a) => (
              <li key={a.id}>
                <Link to={a.link} className="group flex items-start gap-2 text-sm text-ink-soft hover:text-ink">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${a.kind === 'weather' ? 'bg-[#5B7DB1]' : a.kind === 'task' ? 'bg-amber' : 'bg-teal'}`} aria-hidden />
                  <span className="group-hover:underline">{a.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CoverageSummary />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {w.nextAppointment && (
          <section aria-label="Next appointment" className="card rise relative overflow-hidden p-6 xl:col-span-2">
            <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-frost blur-2xl" />
            {!next && <p className="eyebrow relative mb-3">Next appointment</p>}
            {next && isSnowy(weather.forDate(ymd(next.start))?.code ?? -1) && <Snowfall />}
            {next ? (
              <div className="relative">
                <div className="flex items-start gap-4 sm:items-stretch sm:gap-5">
                  <div className="ticket flex w-[4.75rem] shrink-0 sm:w-[5.5rem] flex-col items-center justify-center rounded-2xl px-2 py-3 text-center text-white" aria-hidden>
                    <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] opacity-80">{new Date(next.start).toLocaleDateString('en-US', { month: 'short' })}</span>
                    <span className="display text-[2.6rem] leading-none">{new Date(next.start).getDate()}</span>
                    <span className="mt-1 text-xs opacity-80">{new Date(next.start).toLocaleDateString('en-US', { weekday: 'short' })}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="eyebrow mb-1.5 flex items-center gap-2">Next appointment <span className="chip bg-teal-wash normal-case tracking-normal text-teal-deep">{relDay(next.start)}</span></p>
                    <h2 className="text-2xl font-normal leading-tight md:text-[2rem]">{next.title}</h2>
                    <p className="mt-1 text-ink-soft">{next.clinic && <>{next.clinic} · </>}<span className="font-medium text-ink">{fmtTime(next.start, settings)}</span>, {fmtDate(next.start, { ...settings, dateFormat: 'long' })}</p>
                  </div>
                </div>
                <div className="mt-6 grid gap-3 text-sm md:grid-cols-3">
                  <div className="info-tile"><span className="info-icon"><MapPin size={15} aria-hidden /></span><span>{next.location}</span></div>
                  <div className="info-tile">
                    <span className="info-icon"><Car size={15} aria-hidden /></span>
                    <span>
                      {nextRides.length === 0 ? <span className="text-amber">No ride planned</span> : nextRides.map((r) => (
                        <span key={r.id} className="block">{r.kind === 'backup' || isHomeRide(r) ? `${rideName(r)}: ` : ''}{transportLabel(r, personName)} <span className="text-ink-faint">({r.status})</span></span>
                      ))}
                    </span>
                  </div>
                  <div className="info-tile">
                    <span className="info-icon"><Snowflake size={15} aria-hidden /></span>
                    <span>{weather.forDate(ymd(next.start)) ? <WeatherChip day={weather.forDate(ymd(next.start))} /> : <span className="text-ink-faint">Forecast not available yet</span>}</span>
                  </div>
                </div>
                <div className="mt-5 border-t border-line pt-4"><ReadinessList items={readiness(data, next, weather.forDate(ymd(next.start)))} /></div>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link to={`/appointments/${next.id}`} className="btn-primary">Open appointment <ArrowRight size={15} /></Link>
                  <Link to={`/prep?appointment=${next.id}`} className="btn-secondary">Prep sheet</Link>
                </div>
              </div>
            ) : (
              <Empty icon={<CalendarPlus size={18} />} title="No upcoming appointments">
                <button className="btn-secondary mt-3" onClick={() => open({ type: 'appointment' })}>Add one</button>
              </Empty>
            )}
          </section>
        )}

        {w.weather && (
          <section aria-label="Local weather" className="card rise flex flex-col bg-gradient-to-b from-frost/70 to-card p-6">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Weather · {settings.location.name.split(',')[0]}</p>
              <span className={`chip ${weather.demo ? 'bg-amber-wash text-amber' : 'bg-teal-wash text-teal-deep'}`}>{weather.demo ? 'Demo data' : online ? 'Live' : `Saved ${weather.forecast ? fmtTime(weather.forecast.fetchedAt, settings) : ''}`}</span>
            </div>
            {weather.loading ? (
              <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading weather">
                <div className="h-10 w-24 animate-pulse rounded bg-mist" /><div className="h-4 w-40 animate-pulse rounded bg-mist" />
              </div>
            ) : weather.error ? (
              <div className="mt-4 text-sm">
                <p className="text-ink-soft">Live weather is unavailable right now ({weather.error}).</p>
                <div className="mt-3 flex gap-2"><button className="btn-secondary" onClick={weather.retry}>Try again</button><button className="btn-ghost" onClick={() => setSettings({ weatherSource: 'demo' })}>Use demo weather</button></div>
              </div>
            ) : weather.forecast && (
              <>
                <div className="mt-4 flex items-center gap-4">
                  <WeatherIcon code={weather.forecast.current.code} size={44} className="text-teal-deep" />
                  <div>
                    <p className="display text-5xl font-light">{temp(weather.forecast.current.tempC, settings.tempUnit)}</p>
                    <p className="text-sm text-ink-soft">{describe(weather.forecast.current.code)} · wind {wind(weather.forecast.current.windKmh, settings.tempUnit)}</p>
                  </div>
                </div>
                {todayForecast && <p className="mt-3 text-sm text-ink-soft">Today: high {temp(todayForecast.maxC, settings.tempUnit)}, low {temp(todayForecast.minC, settings.tempUnit)}{travelNote(todayForecast) ? `. ${travelNote(todayForecast)}` : ''}</p>}
                <Link to="/winter" className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-medium text-teal-deep hover:underline">Full forecast <ArrowRight size={14} /></Link>
              </>
            )}
          </section>
        )}

        {w.checklist && (
          <Section title="Today's preparation" className="xl:col-span-1" action={next && <Link to="/checklists" className="text-sm text-teal-deep hover:underline">All checklists</Link>}>
            {nextChecklist ? <ChecklistCard list={nextChecklist} compact showAppointment /> : (
              <Empty icon={<ClipboardList size={18} />} title="No checklist for the next appointment">
                <Link to="/checklists" className="btn-secondary mt-3">Attach a checklist</Link>
              </Empty>
            )}
          </Section>
        )}

        {w.tasks && (
          <Section
            title="Outstanding tasks"
            action={<Segmented label="Task filter" value={taskFilter} onChange={setTaskFilter} options={[{ value: 'all', label: 'All' }, { value: 'mine', label: 'Mine' }]} />}
          >
            {openTasks.length ? <ul className="divide-y divide-line/70">{openTasks.slice(0, 6).map((t) => <TaskRow key={t.id} task={t} />)}</ul> : (
              <Empty icon={<ClipboardList size={18} />} title={taskFilter === 'mine' ? 'Nothing assigned to you' : 'All caught up'} />
            )}
            {openTasks.length > 6 && <Link to="/care-team" className="mt-2 block text-sm text-teal-deep hover:underline">View all {openTasks.length} tasks</Link>}
          </Section>
        )}

        {w.transport && (
          <Section title="Rides" action={<button className="btn-ghost px-2 text-sm" onClick={() => open({ type: 'transport', defaults: next ? { appointmentId: next.id } : undefined })}>Add</button>}>
            {rides.length ? <div className="divide-y divide-line/70">{rides.slice(0, 4).map((t) => <TransportLine key={t.id} t={t} />)}</div> : <Empty icon={<Car size={18} />} title="No rides scheduled" />}
          </Section>
        )}

        {w.caregivers && (
          <Section title="Who's available today" action={<Link to="/care-team" className="text-sm text-teal-deep hover:underline">Care team</Link>}>
            <ul className="space-y-3">
              {caregivers.map((c) => {
                const slots = c.availability.filter((a) => a.day === today);
                return (
                  <li key={c.id} className="flex items-center gap-3">
                    <Avatar person={c} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{c.name}</p>
                      <p className="text-xs text-ink-faint">{c.relation}{c.canDrive ? ' · can drive' : ''}</p>
                    </div>
                    <span className={`chip ${slots.length ? 'bg-teal-wash text-teal-deep' : 'bg-mist text-ink-faint'}`}>
                      {slots.length ? <><Clock size={11} aria-hidden /> {slots.map((s) => `${s.start}–${s.end}`).join(', ')}</> : 'Not today'}
                    </span>
                  </li>
                );
              })}
              {caregivers.length === 0 && <Empty icon={<Clock size={18} />} title="No caregivers added yet" />}
            </ul>
          </Section>
        )}

        {w.upcoming && (
          <Section title="Upcoming appointments" className="xl:col-span-2" action={<Link to="/appointments" className="text-sm text-teal-deep hover:underline">Calendar</Link>}>
            {upcoming.length ? (
              <ul className="divide-y divide-line/70">
                {upcoming.slice(0, 5).map((a) => (
                  <li key={a.id}>
                    <Link to={`/appointments/${a.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-mist/50">
                      <div className="w-14 text-center">
                        <p className="eyebrow">{new Date(a.start).toLocaleDateString('en-US', { month: 'short' })}</p>
                        <p className="display text-2xl leading-none">{new Date(a.start).getDate()}</p>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{a.title}</p>
                        <p className="truncate text-sm text-ink-soft">{fmtTime(a.start, settings)} · {a.clinic || a.location}</p>
                      </div>
                      <WeatherChip day={weather.forDate(ymd(a.start))} />
                      <ReadinessChip items={readiness(data, a, weather.forDate(ymd(a.start)))} />
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <Empty icon={<CalendarPlus size={18} />} title="Nothing scheduled" />}
          </Section>
        )}

        {w.activity && (
          <Section title="Recent activity">
            {data.activity.length ? (
              <ol className="space-y-3">
                {[...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 6).map((ac) => {
                  const p = data.people.find((x) => x.id === ac.actorId);
                  return (
                    <li key={ac.id} className="flex gap-3 text-sm">
                      {p && <Avatar person={p} size={24} />}
                      <p className="text-ink-soft"><span className="font-medium text-ink">{p?.name.split(' ')[0] ?? 'Someone'}</span> {ac.text}<span className="block text-xs text-ink-faint">{relDay(ac.at)}, {fmtTime(ac.at, settings)}</span></p>
                    </li>
                  );
                })}
              </ol>
            ) : <Empty icon={<Clock size={18} />} title="No activity yet" />}
          </Section>
        )}
      </div>
      {Object.values(w).every((v) => !v) && (
        <Empty icon={<ClipboardList size={18} />} title="All dashboard widgets are hidden"><Link to="/settings" className="underline">Choose widgets in Settings</Link></Empty>
      )}
    </div>
  );
}

/** How much of the next month is arranged. Counts only: WarmPath does not score health or risk. */
function CoverageSummary() {
  const { data } = useStore();
  const weather = useWeather();
  const { stats, helpers } = impact(data, new Date(), weather.forDate);
  if (stats.every((s) => s.total === 0)) return null;
  return (
    <section aria-labelledby="coverage-h" className="card rise mb-6 p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="coverage-h" className="text-lg">Care coverage <span className="font-sans text-sm font-normal text-ink-faint">· next 30 days</span></h2>
        <p className="text-sm text-ink-soft">{helpers} {helpers === 1 ? 'person is' : 'people are'} helping</p>
      </div>
      <dl className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = [Car, Snowflake, HandHeart, CheckCircle2][i] ?? CheckCircle2;
          const full = s.total > 0 && s.done >= s.total;
          return (
            <div key={s.label} className="flex items-center gap-3.5 rounded-xl bg-mist/60 p-3.5 ring-1 ring-line/50">
              <Ring value={s.total ? s.done / s.total : 0} tone={s.total === 0 || full ? 'teal' : 'amber'}><Icon size={16} aria-hidden /></Ring>
              <div className="flex min-w-0 flex-col-reverse">
                <dt className="mt-1 text-sm leading-snug text-ink-soft">{s.label}</dt>
                <dd>
                  {s.total === 0 ? <span className="text-sm font-medium text-ink-soft">None needed</span> : (
                    <><span className={`display text-2xl leading-none ${full ? 'text-teal-deep' : 'text-amber'}`}>{s.done}</span><span className="text-sm text-ink-soft"> of {s.total}</span></>
                  )}
                </dd>
              </div>
            </div>
          );
        })}
      </dl>
    </section>
  );
}

/** Circular progress around an icon. Decorative: the numbers next to it carry the meaning. */
function Ring({ value, tone, children }: { value: number; tone: 'teal' | 'amber'; children: React.ReactNode }) {
  const r = 22, c = 2 * Math.PI * r;
  return (
    <span className={`relative flex h-14 w-14 shrink-0 items-center justify-center ${tone === 'teal' ? 'text-teal-deep' : 'text-amber'}`} aria-hidden>
      <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90">
        <circle cx="26" cy="26" r={r} fill="none" stroke="var(--line)" strokeWidth="4" />
        <circle cx="26" cy="26" r={r} fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(1, value))} className="transition-[stroke-dashoffset] duration-700" />
      </svg>
      {children}
    </span>
  );
}
