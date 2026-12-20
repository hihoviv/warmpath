import { useState, type FormEvent } from 'react';
import { MapPin, Search } from 'lucide-react';
import type { Settings, WidgetKey } from '../types';
import { useStore } from '../store/AppStore';
import { searchPlaces, type Place } from '../services/weather';
import { ConfirmDelete, PageHeader, Section, Segmented, Toggle } from '../components/ui';
import { fmtDate, fmtTime } from '../utils/date';

const WIDGETS: { key: WidgetKey; label: string }[] = [
  { key: 'nextAppointment', label: 'Next appointment' },
  { key: 'weather', label: 'Local weather' },
  { key: 'checklist', label: "Today's preparation checklist" },
  { key: 'tasks', label: 'Outstanding tasks' },
  { key: 'transport', label: 'Rides' },
  { key: 'caregivers', label: 'Caregiver availability' },
  { key: 'upcoming', label: 'Upcoming appointments' },
  { key: 'activity', label: 'Recent activity' },
];

export function SettingsPage() {
  const { data, setSettings, resetDemo } = useStore();
  const s = data.settings;
  const sample = new Date();

  return (
    <div>
      <PageHeader eyebrow="Settings" title="Make WarmPath yours" />
      <p className="-mt-4 mb-6 text-sm text-ink-soft">Preferences are saved on this device and apply right away.</p>
      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Reading and display">
          <div className="pb-3">
            <p className="label">Text size</p>
            <Segmented<Settings['textScale']>
              label="Text size"
              value={s.textScale}
              onChange={(v) => setSettings({ textScale: v })}
              options={[{ value: 1, label: 'Default' }, { value: 1.125, label: 'Large' }, { value: 1.25, label: 'Larger' }, { value: 1.375, label: 'Largest' }]}
            />
          </div>
          <div className="divide-y divide-line/70 border-t border-line/70">
            <Toggle id="hc" label="High contrast" description="Stronger text and borders." checked={s.highContrast} onChange={(v) => setSettings({ highContrast: v })} />
            <Toggle id="rm" label="Reduce motion" description="Turn off animations and transitions." checked={s.reducedMotion} onChange={(v) => setSettings({ reducedMotion: v })} />
          </div>
        </Section>

        <Section title="In-app reminders">
          <p className="mb-1 text-sm text-ink-soft">Choose what appears in the dashboard's Heads up panel. WarmPath does not send texts, emails or push notifications.</p>
          <div className="divide-y divide-line/70">
            <Toggle id="n-appt" label="Upcoming appointments" description="The day before and the day of." checked={s.notifications.appointmentReminders} onChange={(v) => setSettings({ notifications: { ...s.notifications, appointmentReminders: v } })} />
            <Toggle id="n-tr" label="Rides" description="Missing or unconfirmed rides within three days." checked={s.notifications.transportReminders} onChange={(v) => setSettings({ notifications: { ...s.notifications, transportReminders: v } })} />
            <Toggle id="n-task" label="Tasks" description="Overdue tasks and open help requests." checked={s.notifications.taskReminders} onChange={(v) => setSettings({ notifications: { ...s.notifications, taskReminders: v } })} />
            <Toggle id="n-wx" label="Weather travel notes" description="Snow, ice or wind forecast on appointment days." checked={s.notifications.weatherNotes} onChange={(v) => setSettings({ notifications: { ...s.notifications, weatherNotes: v } })} />
          </div>
        </Section>

        <Section title="Units and formats">
          <div className="space-y-4">
            <div>
              <p className="label">Temperature</p>
              <Segmented label="Temperature unit" value={s.tempUnit} onChange={(v) => setSettings({ tempUnit: v })} options={[{ value: 'F', label: '°F · mph · in' }, { value: 'C', label: '°C · km/h · cm' }]} />
            </div>
            <div>
              <p className="label">Date format</p>
              <Segmented label="Date format" value={s.dateFormat} onChange={(v) => setSettings({ dateFormat: v })} options={[{ value: 'MDY', label: 'MM/DD/YYYY' }, { value: 'DMY', label: 'DD/MM/YYYY' }, { value: 'long', label: 'Written out' }]} />
            </div>
            <div>
              <p className="label">Time format</p>
              <Segmented label="Time format" value={s.timeFormat} onChange={(v) => setSettings({ timeFormat: v })} options={[{ value: '12h', label: '12-hour' }, { value: '24h', label: '24-hour' }]} />
            </div>
            <p className="text-sm text-ink-faint">Preview: {fmtDate(sample, s)} at {fmtTime(sample, s)}</p>
          </div>
        </Section>

        <LocationSetting />

        <Section title="Dashboard widgets">
          <p className="mb-1 text-sm text-ink-soft">Show only what's useful to you.</p>
          <div className="divide-y divide-line/70">
            {WIDGETS.map((w) => (
              <Toggle key={w.key} id={`w-${w.key}`} label={w.label} checked={s.widgets[w.key]} onChange={(v) => setSettings({ widgets: { ...s.widgets, [w.key]: v } })} />
            ))}
          </div>
        </Section>

        <Section title="Demo and data">
          <div className="divide-y divide-line/70">
            <Toggle id="guide" label="Show demo walkthrough" description="A step-by-step guide through the winter scenario." checked={s.showGuide} onChange={(v) => setSettings({ showGuide: v })} />
          </div>
          <div className="mt-4 rounded-md bg-mist p-4 text-sm text-ink-soft">
            <p>All information is stored only in this browser (localStorage). Everything in the demo is fictional. Please don't enter real medical or personal information in this prototype.</p>
            <div className="mt-3"><ConfirmDelete label="Reset to demo data" onConfirm={resetDemo} /></div>
          </div>
        </Section>
      </div>
    </div>
  );
}

function LocationSetting() {
  const { data, setSettings } = useStore();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Place[] | null>(null);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');

  async function search(e: FormEvent) {
    e.preventDefault();
    if (q.trim().length < 2) return;
    setState('loading');
    try {
      setResults(await searchPlaces(q.trim()));
      setState('idle');
    } catch {
      setState('error');
    }
  }

  return (
    <Section title="Preferred location">
      <p className="mb-3 flex items-center gap-2 text-sm"><MapPin size={15} className="text-teal" aria-hidden /> <span className="font-medium">{data.settings.location.name}</span></p>
      <form onSubmit={search} className="flex gap-2" role="search">
        <label htmlFor="loc-q" className="sr-only">Search for a city</label>
        <input id="loc-q" className="field" placeholder="Search for a city" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn-secondary" disabled={state === 'loading' || q.trim().length < 2}><Search size={15} /> {state === 'loading' ? 'Searching…' : 'Search'}</button>
      </form>
      {state === 'error' && <p role="alert" className="mt-2 text-sm text-danger">Location search is unavailable right now. Check your connection and try again.</p>}
      {results && results.length === 0 && <p className="mt-2 text-sm text-ink-faint">No places found.</p>}
      {results && results.length > 0 && (
        <ul className="mt-2 divide-y divide-line/70 rounded-md border border-line">
          {results.map((r) => (
            <li key={`${r.lat},${r.lon}`}>
              <button className="w-full px-3 py-2 text-left text-sm hover:bg-mist" onClick={() => { setSettings({ location: r }); setResults(null); setQ(''); }}>{r.name}</button>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-3 text-xs text-ink-faint">Used only to request the forecast from Open-Meteo. City search sends just the text you type.</p>
    </Section>
  );
}
