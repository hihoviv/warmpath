import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Ban, CalendarClock, CalendarPlus, Copy, Car, MessageSquare, Phone, CheckCircle2, ClipboardList, Clock, FileText, ListPlus, MapPin, Pencil, RotateCcw, ShieldCheck } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useEditor } from '../components/Editors';
import { useWeather } from '../hooks/useWeather';
import { describe, isSnowy, snow, temp, travelNote, wind } from '../services/weather';
import { Empty, Section } from '../components/ui';
import { ChecklistCard, ReadinessList, Snowfall, TaskRow, TransportLine, WeatherIcon, exportToCalendar } from '../components/shared';
import { readiness } from '../services/readiness';
import { fmtDate, fmtTime, relDay, smsHref, telHref, uid, ymd } from '../utils/date';
import { isActiveRide, isHomeRide, rideName } from '../services/rides';

export function AppointmentDetail() {
  const { id } = useParams();
  const { data, upsert, personName } = useStore();
  const open = useEditor();
  const weather = useWeather();
  const [templateId, setTemplateId] = useState(data.templates[0]?.id ?? '');
  const a = data.appointments.find((x) => x.id === id);
  const s = data.settings;

  if (!a) {
    return <Empty icon={<ClipboardList size={18} />} title="This appointment no longer exists"><Link to="/appointments" className="underline">Back to the calendar</Link></Empty>;
  }

  const rides = data.transports.filter((t) => t.appointmentId === a.id).sort((x, y) => (x.kind === y.kind ? 0 : x.kind === 'primary' ? -1 : 1));
  const hasBackup = rides.some((t) => t.kind === 'backup' && isActiveRide(t));
  const checklist = data.checklists.find((c) => c.appointmentId === a.id);
  const tasks = data.tasks.filter((t) => t.appointmentId === a.id).sort((x, y) => x.due.localeCompare(y.due));
  const day = weather.forDate(ymd(a.start));
  const note = day && travelNote(day);
  const end = new Date(new Date(a.start).getTime() + a.durationMin * 60000);
  const closed = a.status !== 'scheduled'; // completed, cancelled or postponed: nothing left to arrange
  const activeRides = rides.filter(isActiveRide);

  function attachTemplate() {
    const t = data.templates.find((x) => x.id === templateId);
    if (!t) return;
    upsert('checklists', { id: uid(), name: t.name, appointmentId: a!.id, items: t.items.map((text) => ({ id: uid(), text, done: false })) }, `attached "${t.name}" to ${a!.title}`);
  }

  return (
    <div>
      <Link to="/appointments" className="mb-5 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"><ArrowLeft size={15} /> Calendar</Link>

      <header className="card rise relative mb-6 overflow-hidden p-6 md:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-frost blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-start gap-5">
          <div aria-hidden className={`ticket hidden w-[5.5rem] shrink-0 flex-col items-center justify-center rounded-2xl py-3 text-white sm:flex ${a.status !== 'scheduled' ? 'opacity-60 grayscale' : ''}`}>
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.14em] opacity-80">{new Date(a.start).toLocaleDateString('en-US', { month: 'short' })}</span>
            <span className="display text-[2.6rem] leading-none">{new Date(a.start).getDate()}</span>
            <span className="mt-1 text-xs opacity-80">{new Date(a.start).toLocaleDateString('en-US', { weekday: 'short' })}</span>
          </div>
          <div>
            <p className="eyebrow mb-2">{{ completed: 'Completed appointment', cancelled: 'Cancelled', postponed: 'Postponed: needs a new date', scheduled: relDay(a.start) }[a.status]}</p>
            <h1 className="text-3xl font-normal md:text-[2.5rem] md:leading-tight">{a.title}</h1>
            {a.clinic && <p className="mt-1 text-lg text-ink-soft">{a.clinic}</p>}
            <div className="mt-5 flex flex-col gap-2 text-sm sm:flex-row sm:gap-6">
              <span className="flex items-center gap-2"><Clock size={16} className="text-teal" aria-hidden />{fmtDate(a.start, s)} · {fmtTime(a.start, s)}–{fmtTime(end, s)}</span>
              <span className="flex items-center gap-2"><MapPin size={16} className="text-teal" aria-hidden />{a.location}</span>
              {a.clinicPhone && <a href={telHref(a.clinicPhone)} className="flex items-center gap-2 whitespace-nowrap hover:underline"><Phone size={16} className="text-teal" aria-hidden />{a.clinicPhone}<span className="sr-only">, call the clinic</span></a>}
            </div>
          </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-secondary" onClick={() => open({ type: 'appointment', initial: a })}><Pencil size={15} /> Edit</button>
            {closed ? (
              <button className="btn-secondary" onClick={() => upsert('appointments', { ...a, status: 'scheduled' }, `reopened "${a.title}"`)}><RotateCcw size={15} /> {a.status === 'completed' ? 'Reopen' : 'Back on schedule'}</button>
            ) : (
              <>
                <button className="btn-secondary" onClick={() => upsert('appointments', { ...a, status: 'completed' }, `marked "${a.title}" as completed`)}><CheckCircle2 size={15} /> Mark completed</button>
                <button className="btn-secondary" onClick={() => upsert('appointments', { ...a, status: 'postponed' }, `postponed "${a.title}"`)}><CalendarClock size={15} /> Postpone</button>
                <button className="btn-secondary" onClick={() => upsert('appointments', { ...a, status: 'cancelled' }, `cancelled "${a.title}"`)}><Ban size={15} /> Cancel visit</button>
              </>
            )}
            <button className="btn-secondary" onClick={() => open({ type: 'appointment', copyFrom: a })}><Copy size={15} /> Duplicate</button>
            <button className="btn-secondary" onClick={() => exportToCalendar(data, [a], personName, `${a.title.replace(/[^\w-]+/g, '-').toLowerCase()}.ics`)}><CalendarPlus size={15} /> Add to calendar</button>
            <Link to={`/prep?appointment=${a.id}`} className="btn-primary"><FileText size={15} /> Prep sheet</Link>
          </div>
        </div>
        {!closed && <div className="relative mt-6 border-t border-line pt-4"><ReadinessList items={readiness(data, a, day)} /></div>}
        {(a.status === 'cancelled' || a.status === 'postponed') && activeRides.length > 0 && (
          <div role="status" className="relative mt-6 flex flex-wrap items-center gap-3 rounded-md bg-amber-wash px-4 py-3 text-sm text-amber">
            <span className="font-medium">{activeRides.length} {activeRides.length === 1 ? 'ride is' : 'rides are'} still booked for this visit. Let the {activeRides.length === 1 ? 'driver' : 'drivers'} know.</span>
            <button className="btn-secondary ml-auto py-1.5" onClick={() => { activeRides.forEach((t) => upsert('transports', { ...t, status: 'cancelled' })); upsert('appointments', a, `cancelled the rides for "${a.title}"`); }}>Cancel its rides</button>
          </div>
        )}
        {a.status === 'postponed' && <p className="relative mt-3 text-sm text-ink-soft">Choose <strong>Edit</strong> and set the new date. Rides move with it, and drivers are asked to confirm again.</p>}
      </header>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Section title="Weather that day" className="relative overflow-hidden bg-gradient-to-b from-frost/50 to-card">
          {day && isSnowy(day.code) && <Snowfall />}
          {weather.loading ? <div className="h-16 animate-pulse rounded bg-mist" aria-label="Loading weather" /> :
            weather.error ? <p className="text-sm text-ink-soft">Live weather is unavailable. <Link to="/winter" className="underline">Open winter planning</Link> to retry or switch to demo data.</p> :
            day ? (
              <div>
                <div className="flex items-center gap-4">
                  <WeatherIcon code={day.code} size={40} className="text-teal-deep" />
                  <div>
                    <p className="font-medium">{describe(day.code)}</p>
                    <p className="text-sm text-ink-soft">High {temp(day.maxC, s.tempUnit)} · Low {temp(day.minC, s.tempUnit)}</p>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-md bg-card/70 p-2"><dt className="text-xs text-ink-faint">Snowfall</dt><dd className="font-medium">{snow(day.snowCm, s.tempUnit)}</dd></div>
                  <div className="rounded-md bg-card/70 p-2"><dt className="text-xs text-ink-faint">Max wind</dt><dd className="font-medium">{wind(day.windKmh, s.tempUnit)}</dd></div>
                </dl>
                {note && <p className="mt-3 rounded-md border border-line bg-card px-3 py-2 text-sm">{note}</p>}
                <p className="mt-3 text-xs text-ink-faint">{weather.demo ? 'Simulated demo forecast.' : 'Live forecast from Open-Meteo.'} For planning travel only.</p>
              </div>
            ) : <p className="text-sm text-ink-soft">The forecast doesn't reach this date yet. Check back closer to the day.</p>}
        </Section>

        <Section
          title="Transportation"
          className="xl:col-span-2"
          action={<button className="btn-ghost px-2 text-sm" onClick={() => open({ type: 'transport', defaults: { appointmentId: a.id, kind: rides.some((r) => r.kind === 'primary' && !isHomeRide(r) && isActiveRide(r)) ? 'backup' : 'primary' } })}>Add ride</button>}
        >
          {rides.length ? <div className="divide-y divide-line/70">{rides.map((t) => <TransportLine key={t.id} t={t} />)}</div> : <Empty icon={<Car size={18} />} title="No ride planned yet" />}
          {!closed && rides.some((t) => isActiveRide(t) && data.people.find((p) => p.id === t.driverId)?.phone) && (
            <div className="mt-3 flex flex-wrap gap-2">
              {rides.filter((t) => isActiveRide(t)).map((t) => {
                const driver = data.people.find((p) => p.id === t.driverId);
                if (!driver?.phone) return null;
                const msg = `Hi ${driver.name.split(' ')[0]}, a reminder about the ${rideName(t).toLowerCase()} ${isHomeRide(t) ? 'from' : 'to'} ${a.title} on ${fmtDate(a.start, s)}: pickup ${t.flexible ? `around ${fmtTime(t.pickupTime, s)} (I'll call when I'm done)` : `at ${fmtTime(t.pickupTime, s)}`} from ${t.pickupAddress}. Thank you!`;
                return <a key={t.id} href={smsHref(driver.phone, msg)} className="btn-secondary py-1.5 text-sm"><MessageSquare size={15} /> Text {driver.name.split(' ')[0]} about the {rideName(t).toLowerCase()}</a>;
              })}
            </div>
          )}
          {!closed && !hasBackup && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-dashed border-teal/50 bg-teal-wash/40 px-4 py-3">
              <p className="flex items-center gap-2 text-sm"><ShieldCheck size={16} className="text-teal" aria-hidden />No backup plan yet{note ? ', and the forecast shows winter weather' : ''}.</p>
              <button className="btn-primary" onClick={() => open({ type: 'transport', defaults: { appointmentId: a.id, kind: 'backup', mode: 'rideshare' } })}>Create backup plan</button>
            </div>
          )}
        </Section>

        <Section title="Preparation checklist" className="xl:col-span-2">
          {checklist ? <ChecklistCard list={checklist} /> : data.templates.length ? (
            <div>
              <p className="mb-3 text-sm text-ink-soft">Attach a checklist from one of your templates.</p>
              <div className="flex flex-wrap gap-2">
                <label htmlFor="tpl" className="sr-only">Template</label>
                <select id="tpl" className="field max-w-xs" value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                  {data.templates.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.items.length} items)</option>)}
                </select>
                <button className="btn-primary" onClick={attachTemplate}>Attach checklist</button>
              </div>
            </div>
          ) : <Empty icon={<ClipboardList size={18} />} title="No templates yet"><Link className="underline" to="/checklists">Create one</Link></Empty>}
        </Section>

        <Section title="Related tasks" action={<button className="btn-ghost px-2 text-sm" onClick={() => open({ type: 'task', defaults: { appointmentId: a.id, due: ymd(a.start) } })}><ListPlus size={15} /> Add</button>}>
          {tasks.length ? <ul className="divide-y divide-line/70">{tasks.map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <Empty icon={<ListPlus size={18} />} title="No tasks linked" />}
        </Section>

        <Section title="Notes" className="xl:col-span-1">
          {a.notes ? <p className="whitespace-pre-line text-sm leading-relaxed text-ink-soft">{a.notes}</p> : <p className="text-sm text-ink-faint">No notes yet. Use Edit to add check-in or parking details.</p>}
        </Section>

        <Section title="Questions for the healthcare team" className="xl:col-span-2">
          {a.questions.length ? (
            <ol className="list-decimal space-y-1.5 pl-5 text-sm marker:text-ink-faint">{a.questions.map((q, i) => <li key={i}>{q}</li>)}</ol>
          ) : a.noQuestions ? <p className="text-sm text-ink-soft">No questions this time.</p> : (
            <div className="text-sm text-ink-faint">
              <p>No questions yet. Use Edit to add them, then turn them into a prep sheet.</p>
              <button className="btn-ghost -ml-2 mt-1 px-2 text-sm" onClick={() => upsert('appointments', { ...a, noQuestions: true }, `noted no questions for "${a.title}"`)}>No questions this time</button>
            </div>
          )}
        </Section>
      </div>
    </div>
  );
}
