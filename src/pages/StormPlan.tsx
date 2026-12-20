import { Link } from 'react-router-dom';
import { CloudSnow, Info, Printer, Share2 } from 'lucide-react';
import { shareText } from '../services/share';
import type { Transport } from '../types';
import { useStore } from '../store/AppStore';
import { useWeather } from '../hooks/useWeather';
import { describe, temp, travelNote } from '../services/weather';
import { transportLabel } from '../components/shared';
import { TRANSPORT_MODES } from '../components/forms';
import { Empty, PageHeader } from '../components/ui';
import { addDays, fmtDate, fmtTime, ymd } from '../utils/date';
import { isActiveRide, isHomeRide } from '../services/rides';

const DAYS = 7;

/** A one-page, printable plan for the coming week: who drives, who to call, what's arranged. Logistics only. */
export function StormPlan() {
  const { data, personName } = useStore();
  const weather = useWeather();
  const s = data.settings;
  const now = new Date();
  const until = addDays(now, DAYS);
  const patient = data.people.find((p) => p.role === 'patient');
  const phoneOf = (id: string | null) => data.people.find((p) => p.id === id)?.phone;

  const appts = data.appointments
    .filter((a) => a.status === 'scheduled' && new Date(a.start) >= now && new Date(a.start) <= until)
    .sort((a, b) => a.start.localeCompare(b.start));
  const tasks = data.tasks
    .filter((t) => t.status === 'open' && t.due >= ymd(now) && t.due <= ymd(until))
    .sort((a, b) => a.due.localeCompare(b.due));
  const contacts = data.people.filter((p) => p.role === 'caregiver');
  const clinics = [...new Map(appts.filter((a) => a.clinicPhone).map((a) => [a.clinicPhone, a])).values()];

  const rideLine = (t: Transport | undefined) => {
    if (!t) return null;
    const mode = TRANSPORT_MODES.find((m) => m.value === t.mode)?.label ?? t.mode;
    const who = transportLabel(t, personName) || mode;
    const phone = t.mode === 'caregiver' ? phoneOf(t.driverId) : undefined;
    return `${who}${phone ? `, ${phone}` : ''} · pickup ${t.flexible ? `around ${fmtTime(t.pickupTime, s)}, call when ready` : fmtTime(t.pickupTime, s)}${t.pickupAddress ? ` from ${t.pickupAddress}` : ''}${t.status === 'requested' ? ' · NOT CONFIRMED YET' : ''}`;
  };

  // Same content as the printed page, as plain text for a group chat.
  const asText = () => {
    const lines = [`Storm plan for ${patient?.name ?? 'the patient'}, ${fmtDate(now, s)} to ${fmtDate(until, s)}`, ''];
    if (!appts.length) lines.push(`No appointments in the next ${DAYS} days.`);
    for (const a of appts) {
      const rides = data.transports.filter((t) => t.appointmentId === a.id && isActiveRide(t));
      const day = weather.forDate(ymd(a.start));
      const note = day && travelNote(day);
      if (a !== appts[0]) lines.push('');
      lines.push(`${fmtDate(a.start, { ...s, dateFormat: 'long' })}, ${fmtTime(a.start, s)}: ${a.title}${a.clinic ? ` at ${a.clinic}` : ''}`);
      if (day) lines.push(`  Weather: ${describe(day.code)}${note ? ' (snow or ice)' : ''}`);
      lines.push(`  Ride: ${rideLine(rides.find((t) => t.kind === 'primary' && !isHomeRide(t))) ?? 'NOT ARRANGED YET'}`);
      lines.push(`  Ride home: ${rideLine(rides.find(isHomeRide)) ?? 'NOT ARRANGED YET'}`);
      lines.push(`  Backup: ${rideLine(rides.find((t) => t.kind === 'backup' && !isHomeRide(t))) ?? (note ? 'NOT ARRANGED YET' : 'none')}`);
      if (a.clinicPhone) lines.push(`  Clinic: ${a.clinicPhone}`);
    }
    const needed = tasks.filter((t) => !t.assigneeId);
    if (needed.length) lines.push('', 'Still needs a volunteer:', ...needed.map((t) => `  - ${t.title} (by ${fmtDate(t.due + 'T12:00', s)})`));
    return lines.join('\n');
  };
  const share = () => shareText('Storm plan', asText(), {
    phones: [...data.people.map((p) => p.phone), ...appts.map((a) => a.clinicPhone ?? '')],
    addresses: [...appts.map((a) => a.location), ...data.transports.map((t) => t.pickupAddress).filter((x) => x !== 'Home')],
  });

  return (
    <div>
      <div className="no-print">
        <PageHeader eyebrow="Winter planning" title="Storm plan">
          <button className="btn-secondary" onClick={share}><Share2 size={16} /> Share as text</button>
          <button className="btn-primary" onClick={() => window.print()}><Printer size={16} /> Print</button>
        </PageHeader>
        <p className="mb-5 flex items-start gap-2 rounded-md bg-mist px-4 py-3 text-sm text-ink-soft">
          <Info size={16} className="mt-0.5 shrink-0" aria-hidden />
          One page for the fridge or a wallet: the next {DAYS} days of appointments, rides, backups and phone numbers, built from what you entered. Print it before a storm in case phones or internet go down.
        </p>
      </div>

      <article className="card print-area rise mx-auto max-w-3xl p-8 md:p-12" aria-label="Storm plan">
        <header className="mb-7 border-b border-line pb-5">
          <p className="eyebrow mb-2">WarmPath · Storm plan</p>
          <h2 className="text-3xl font-normal">{patient?.name}{patient?.phone ? <span className="font-sans text-base text-ink-soft"> · {patient.phone}</span> : null}</h2>
          <p className="mt-1 text-ink-soft">{fmtDate(now, s)} to {fmtDate(until, s)} · printed {fmtDate(now, s)}</p>
        </header>

        <div className="space-y-7">
          <section className="break-inside-avoid">
            <h3 className="eyebrow mb-3 text-teal-deep">Appointments and rides</h3>
            {appts.length === 0 ? <p className="text-ink-soft">No appointments in the next {DAYS} days.</p> : (
              <ol className="space-y-4">
                {appts.map((a) => {
                  const rides = data.transports.filter((t) => t.appointmentId === a.id && isActiveRide(t));
                  const primary = rides.find((t) => t.kind === 'primary' && !isHomeRide(t));
                  const backup = rides.find((t) => t.kind === 'backup' && !isHomeRide(t));
                  const day = weather.forDate(ymd(a.start));
                  const note = day && travelNote(day);
                  return (
                    <li key={a.id} className="break-inside-avoid rounded-md border border-line p-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className="font-semibold">{fmtDate(a.start, { ...s, dateFormat: 'long' })}, {fmtTime(a.start, s)}</p>
                        {day && <p className={`flex items-center gap-1 text-sm ${note ? 'font-medium text-amber' : 'text-ink-soft'}`}>{note && <CloudSnow size={14} aria-hidden />}{describe(day.code)}, {temp(day.maxC, s.tempUnit)}/{temp(day.minC, s.tempUnit)}</p>}
                      </div>
                      <p>{a.title}{a.clinic ? ` · ${a.clinic}` : ''}</p>
                      <p className="text-sm text-ink-soft">{a.location}{a.clinicPhone ? ` · Clinic ${a.clinicPhone}` : ''}</p>
                      <dl className="mt-2 grid gap-1 text-sm sm:grid-cols-[7rem_1fr]">
                        <dt className="text-ink-faint">Ride</dt><dd>{rideLine(primary) ?? <span className="font-medium text-amber">Not arranged yet</span>}</dd>
                        <dt className="text-ink-faint">Ride home</dt><dd>{rideLine(rides.find(isHomeRide)) ?? <span className="font-medium text-amber">Not arranged yet</span>}</dd>
                        <dt className="text-ink-faint">Backup ride</dt><dd>{rideLine(backup) ?? <span className={note ? 'font-medium text-amber' : 'text-ink-soft'}>{note ? 'Not arranged yet. Snow or ice is forecast' : 'None'}</span>}</dd>
                      </dl>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="break-inside-avoid">
            <h3 className="eyebrow mb-3 text-teal-deep">If a ride falls through</h3>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Call the backup driver listed above, or anyone under "Who to call" who can drive.</li>
              <li>{clinics.length ? <>Call the clinic ({clinics.map((a) => `${a.clinic || a.title}: ${a.clinicPhone}`).join('; ')}) </> : 'Call the clinic '}to say you may be late or need to reschedule.</li>
              <li>If roads are unsafe, waiting is OK. Reschedule rather than drive in a storm.</li>
            </ol>
          </section>

          <section className="break-inside-avoid">
            <h3 className="eyebrow mb-3 text-teal-deep">Who to call</h3>
            {contacts.length === 0 ? <p className="text-ink-soft">No caregivers added yet. <Link className="underline no-print" to="/care-team">Add one</Link></p> : (
              <table className="w-full text-sm">
                <tbody className="divide-y divide-line/70">
                  {contacts.map((c) => (
                    <tr key={c.id}>
                      <td className="py-1.5 pr-3 font-medium">{c.name}</td>
                      <td className="py-1.5 pr-3 text-ink-soft">{c.relation}{c.canDrive ? ' · can drive' : ''}</td>
                      <td className="py-1.5 text-right tabular-nums">{c.phone || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section className="break-inside-avoid">
            <h3 className="eyebrow mb-3 text-teal-deep">Help arranged this week</h3>
            {tasks.length === 0 ? <p className="text-ink-soft">Nothing due this week.</p> : (
              <ul className="space-y-1 text-sm">
                {tasks.map((t) => (
                  <li key={t.id} className="flex flex-wrap justify-between gap-x-3">
                    <span>☐ {t.title}</span>
                    <span className={t.assigneeId ? 'text-ink-soft' : 'font-medium text-amber'}>{t.assigneeId ? personName(t.assigneeId) : 'Needs a volunteer'} · {fmtDate(t.due + 'T12:00', s)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <p className="mt-8 border-t border-line pt-4 text-xs text-ink-faint">
          Made with WarmPath. Weather: {weather.demo ? 'simulated demo forecast' : 'Open-Meteo forecast'}; check it again the night before. This plan covers rides and arrangements only. For medical questions, contact the care team.
        </p>
      </article>
      {appts.length === 0 && tasks.length === 0 && <div className="no-print mt-4"><Empty icon={<CloudSnow size={18} />} title="Add appointments to fill in your plan"><Link to="/appointments" className="underline">Go to the calendar</Link></Empty></div>}
    </div>
  );
}
