import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, MapPin, Phone, Square, Volume2 } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { useWeather } from '../hooks/useWeather';
import { describe, temp, travelNote } from '../services/weather';
import { isActiveRide, isHomeRide, RIDE_STATUS } from '../services/rides';
import { fmtDate, fmtTime, relDay, telHref, ymd } from '../utils/date';
import { transportLabel } from './shared';

const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** Today with only the essentials: next visit, who is driving, one-tap calls, read aloud. */
export function SimpleToday() {
  const { data, me, personName, setSettings } = useStore();
  const weather = useWeather();
  const [speaking, setSpeaking] = useState(false);
  const s = data.settings;
  useEffect(() => () => { if (canSpeak) speechSynthesis.cancel(); }, []);

  const now = Date.now();
  const next = data.appointments
    .filter((a) => a.status === 'scheduled' && new Date(a.start).getTime() + a.durationMin * 60000 >= now)
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  const rides = next ? data.transports.filter((t) => t.appointmentId === next.id && isActiveRide(t)).sort((a, b) => a.pickupTime.localeCompare(b.pickupTime)) : [];
  const toBring = next ? data.checklists.find((c) => c.appointmentId === next.id)?.items.filter((i) => !i.done) ?? [] : [];
  const day = next && weather.forDate(ymd(next.start));
  const note = day && travelNote(day);
  const today = weather.forDate(ymd(new Date()));

  const rideText = (t: (typeof rides)[number]) =>
    `${isHomeRide(t) ? 'Ride home' : 'Ride there'}: ${transportLabel(t, personName)}, ${t.flexible ? `around ${fmtTime(t.pickupTime, s)}, call when you're done` : `pickup at ${fmtTime(t.pickupTime, s)}`}. ${RIDE_STATUS[t.status]}.`;

  function speak() {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    if (speaking) { setSpeaking(false); return; }
    const parts = [`Today is ${fmtDate(new Date(), { ...s, dateFormat: 'long' })}.`];
    if (today) parts.push(`The weather: ${describe(today.code)}, high of ${temp(today.maxC, s.tempUnit)}.`);
    if (next) {
      parts.push(`Your next appointment is ${next.title}, ${relDay(next.start).toLowerCase()}, ${fmtDate(next.start, { ...s, dateFormat: 'long' })} at ${fmtTime(next.start, s)}, at ${next.location}.`);
      rides.forEach((t) => parts.push(rideText(t)));
      if (!rides.some((t) => !isHomeRide(t))) parts.push('No ride there is planned yet.');
      if (note) parts.push(note);
      if (toBring.length) parts.push(`Still to do or bring: ${toBring.map((i) => i.text).join('; ')}.`);
    } else parts.push('No appointments are coming up.');
    const u = new SpeechSynthesisUtterance(parts.join(' '));
    u.rate = 0.9;
    u.onend = u.onerror = () => setSpeaking(false);
    setSpeaking(true);
    speechSynthesis.speak(u);
  }

  const big = 'flex min-h-14 items-center justify-center gap-2 rounded-lg px-5 text-lg font-semibold';

  return (
    <div className="mx-auto max-w-2xl space-y-5 text-lg">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-1">{fmtDate(new Date(), { ...s, dateFormat: 'long' })}</p>
          <h1 className="text-4xl font-normal">Hello, {me.name.split(' ')[0]}.</h1>
          {today && <p className="mt-1 text-ink-soft">{describe(today.code)}, high {temp(today.maxC, s.tempUnit)}{weather.demo ? ' (demo weather)' : ''}</p>}
        </div>
        <div className="flex gap-2">
          {canSpeak && <button className={`${big} btn-secondary`} onClick={speak}>{speaking ? <><Square size={18} aria-hidden /> Stop</> : <><Volume2 size={20} aria-hidden /> Read aloud</>}</button>}
          <button className="btn-ghost text-base" onClick={() => setSettings({ simpleView: false })}>Full view</button>
        </div>
      </header>

      {!next ? (
        <section className="card p-6"><p className="text-xl">No appointments coming up.</p></section>
      ) : (
        <section aria-label="Next appointment" className="card space-y-4 p-6">
          <p className="eyebrow">Next appointment · {relDay(next.start)}</p>
          <div>
            <h2 className="text-3xl font-normal">{next.title}</h2>
            <p className="mt-2 text-2xl font-medium">{fmtDate(next.start, { ...s, dateFormat: 'long' })} at {fmtTime(next.start, s)}</p>
            <p className="mt-1 flex items-start gap-2 text-ink-soft"><MapPin size={20} className="mt-1 shrink-0 text-teal" aria-hidden />{next.clinic ? `${next.clinic}, ` : ''}{next.location}</p>
          </div>
          {note && <p className="rounded-md bg-amber-wash px-4 py-3 text-amber">{note}</p>}
          {next.clinicPhone && <a href={telHref(next.clinicPhone)} className={`${big} btn-secondary w-full`}><Phone size={20} aria-hidden /> Call the clinic</a>}
          <Link to={`/appointments/${next.id}`} className="block text-base text-teal-deep underline">All details</Link>
        </section>
      )}

      {next && (
        <section aria-label="Rides" className="card space-y-4 p-6">
          <h2 className="flex items-center gap-2 text-2xl font-normal"><Car size={22} className="text-teal" aria-hidden /> Rides</h2>
          {!rides.some((t) => !isHomeRide(t)) && <p className="font-medium text-amber">No ride there is planned yet.</p>}
          {rides.map((t) => {
            const driver = data.people.find((p) => p.id === t.driverId);
            return (
              <div key={t.id} className="space-y-2 border-t border-line pt-4 first:border-0 first:pt-0">
                <p>{rideText(t)}</p>
                {driver?.phone && <a href={telHref(driver.phone)} className={`${big} btn-primary w-full`}><Phone size={20} aria-hidden /> Call {driver.name.split(' ')[0]}</a>}
              </div>
            );
          })}
        </section>
      )}

      {toBring.length > 0 && (
        <section aria-label="Still to do" className="card p-6">
          <h2 className="mb-3 text-2xl font-normal">Still to do or bring</h2>
          <ul className="list-disc space-y-1.5 pl-6">{toBring.map((i) => <li key={i.id}>{i.text}</li>)}</ul>
        </section>
      )}
    </div>
  );
}
