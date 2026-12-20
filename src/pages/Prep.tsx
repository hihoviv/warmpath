import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, Copy, FileText, Info, Printer } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useWeather } from '../hooks/useWeather';
import { groupQuestions, noteBullets, toPlainText, type PrepSection } from '../services/prepDoc';
import { describe, snow, temp, travelNote } from '../services/weather';
import { transportLabel } from '../components/shared';
import { TRANSPORT_MODES } from '../components/forms';
import { Empty, PageHeader } from '../components/ui';
import { DEMO_APPT_ID } from '../data/demo';
import { fmtDate, fmtTime, ymd } from '../utils/date';
import { isActiveRide, rideName } from '../services/rides';

export function Prep() {
  const { data, personName, markVisited } = useStore();
  const weather = useWeather();
  const [params, setParams] = useSearchParams();
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');
  const s = data.settings;
  const choices = [...data.appointments].sort((a, b) => a.start.localeCompare(b.start));
  const fallback = choices.find((a) => a.status === 'scheduled' && new Date(a.start) >= new Date()) ?? choices[0];
  const a = data.appointments.find((x) => x.id === params.get('appointment')) ?? fallback;

  useEffect(() => { if (a?.id === DEMO_APPT_ID) markVisited('prep'); }, [a?.id, markVisited]);

  if (!a) return <><PageHeader eyebrow="Prep sheet" title="Appointment preparation" /><div className="card"><Empty icon={<FileText size={18} />} title="Add an appointment first"><Link to="/appointments" className="underline">Go to the calendar</Link></Empty></div></>;

  // Build the sheet from the user's own data only.
  const rides = data.transports.filter((t) => t.appointmentId === a.id && isActiveRide(t)).sort((x, y) => (x.kind === y.kind ? 0 : x.kind === 'primary' ? -1 : 1));
  const day = weather.forDate(ymd(a.start));
  const checklist = data.checklists.find((c) => c.appointmentId === a.id);
  const tasks = data.tasks.filter((t) => t.appointmentId === a.id);
  const groups = groupQuestions(a.questions);
  const bullets = noteBullets(a.notes);
  const end = new Date(new Date(a.start).getTime() + a.durationMin * 60000);

  const sections: PrepSection[] = [
    { heading: 'Appointment', lines: [`${fmtDate(a.start, { ...s, dateFormat: 'long' })}, ${fmtTime(a.start, s)} to ${fmtTime(end, s)}`, ...(a.clinic ? [a.clinic] : []), a.location, ...(a.clinicPhone ? [`Clinic phone: ${a.clinicPhone}`] : [])] },
    {
      heading: 'Getting there',
      lines: rides.length
        ? rides.map((r) => {
            const phone = data.people.find((p) => p.id === r.driverId)?.phone;
            return `${rideName(r)}: ${transportLabel(r, personName)} (${TRANSPORT_MODES.find((m) => m.value === r.mode)?.label.toLowerCase()}), pickup ${r.flexible ? `around ${fmtTime(r.pickupTime, s)}, call when ready,` : fmtTime(r.pickupTime, s)} from ${r.pickupAddress}${phone ? `, ${phone}` : ''}, ${r.status}${r.notes ? `. ${r.notes}` : ''}`;
          })
        : ['No ride has been planned yet.'],
    },
    ...(day ? [{ heading: `Weather forecast (${weather.demo ? 'demo data' : 'live'})`, lines: [`${describe(day.code)}, high ${temp(day.maxC, s.tempUnit)}, low ${temp(day.minC, s.tempUnit)}${day.snowCm > 0 ? `, ${snow(day.snowCm, s.tempUnit)} snow` : ''}`, ...(travelNote(day) ? [travelNote(day)!] : [])] }] : []),
    ...(bullets.length ? [{ heading: 'My notes', lines: bullets }] : []),
    ...groups.map((g) => ({ heading: `Questions: ${g.category}`, lines: g.questions })),
    ...(checklist ? [{ heading: `Preparation (${checklist.items.filter((i) => i.done).length}/${checklist.items.length} done)`, lines: checklist.items.map((i) => `${i.done ? '[x]' : '[ ]'} ${i.text}`) }] : []),
    ...(tasks.length ? [{ heading: 'Help arranged', lines: tasks.map((t) => `${t.title}: ${personName(t.assigneeId)}${t.status === 'done' ? ' (done)' : ''}`) }] : []),
  ];
  const docTitle = `Preparation sheet: ${a.title}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(toPlainText(docTitle, sections));
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
    setTimeout(() => setCopied('idle'), 2500);
  }

  return (
    <div>
      <div className="no-print">
        <PageHeader eyebrow="Appointment preparation assistant" title="Prep sheet">
          <button className="btn-secondary" onClick={copy}>{copied === 'ok' ? <><Check size={16} /> Copied</> : <><Copy size={16} /> Copy text</>}</button>
          <button className="btn-primary" onClick={() => window.print()}><Printer size={16} /> Print</button>
        </PageHeader>
        {copied === 'fail' && <p role="alert" className="mb-3 text-sm text-danger">Your browser blocked clipboard access. Select the text below and copy it manually.</p>}
        <span aria-live="polite" className="sr-only">{copied === 'ok' ? 'Copied to clipboard' : ''}</span>

        <div className="mb-5 flex flex-wrap items-end gap-4">
          <div className="min-w-[16rem] flex-1">
            <label htmlFor="prep-appt" className="label">Appointment</label>
            <select id="prep-appt" className="field" value={a.id} onChange={(e) => setParams({ appointment: e.target.value })}>
              {choices.map((x) => <option key={x.id} value={x.id}>{x.title} · {fmtDate(x.start, s)}{x.status !== 'scheduled' ? ` (${x.status})` : ''}</option>)}
            </select>
          </div>
          <Link to={`/appointments/${a.id}`} className="btn-ghost">Edit notes and questions</Link>
        </div>
        <p className="mb-5 flex items-start gap-2 rounded-md bg-mist px-4 py-3 text-sm text-ink-soft">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
          This sheet is assembled by simple rules from what you entered: questions are sorted by keywords and notes are split into bullet points. It is not AI, adds no new information, and is not medical advice.
        </p>
      </div>

      <article className="card print-area rise mx-auto max-w-3xl p-8 md:p-12" aria-label={docTitle}>
        <header className="mb-8 border-b border-line pb-6">
          <p className="eyebrow mb-2">WarmPath · Preparation sheet</p>
          <h2 className="text-3xl font-normal">{a.title}</h2>
          <p className="mt-1 text-ink-soft">{data.people.find((p) => p.role === 'patient')?.name} · prepared {fmtDate(new Date(), s)}</p>
        </header>
        <div className="space-y-7">
          {sections.map((sec) => (
            <section key={sec.heading} className="break-inside-avoid">
              <h3 className="eyebrow mb-2.5 text-teal-deep">{sec.heading}</h3>
              {sec.heading.startsWith('Questions') ? (
                <ol className="space-y-3">
                  {sec.lines.map((l, i) => (
                    <li key={i} className="text-[0.95rem]">
                      <p className="font-medium">{l}</p>
                      <div className="mt-2 h-6 border-b border-dashed border-line" aria-hidden />
                    </li>
                  ))}
                </ol>
              ) : (
                <ul className="space-y-1.5 text-[0.95rem] leading-relaxed">{sec.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
              )}
            </section>
          ))}
          {groups.length === 0 && <p className="text-sm text-ink-faint">No questions entered yet. Add them on the appointment page to include them here.</p>}
        </div>
        <footer className="mt-10 border-t border-line pt-4 text-xs text-ink-faint">Generated from information entered in WarmPath. Bring this sheet to help organize your visit; your care team is the source for medical guidance.</footer>
      </article>
    </div>
  );
}
