import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Car, Check, Clock, Cloud, Repeat, Share2, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Plus, Snowflake, Sun, Trash2, X } from 'lucide-react';
import type { AppData, Appointment, Checklist, Task, Transport } from '../types';
import { downloadFile, toIcs } from '../services/ics';
import type { ReadinessItem } from '../services/readiness';
import { useStore } from '../store/AppStore';
import { describe, isIcy, isSnowy, temp, type DayForecast } from '../services/weather';
import { fmtDate, fmtTime, fromYmd, daysBetween, uid, ymd } from '../utils/date';
import { nextRepeat } from '../store/records';
import { shareText } from '../services/share';
import { Avatar, Progress } from './ui';
import { useEditor } from './Editors';
import { TASK_CATEGORIES, TRANSPORT_MODES } from './forms';
import { isActiveRide, isHomeRide, RIDE_STATUS, rideName } from '../services/rides';

export function WeatherIcon({ code, size = 20, className = '' }: { code: number; size?: number; className?: string }) {
  const props = { size, className, strokeWidth: 1.6, 'aria-hidden': true as const };
  if (isSnowy(code)) return code === 75 ? <Snowflake {...props} /> : <CloudSnow {...props} />;
  if (isIcy(code)) return <CloudDrizzle {...props} />;
  if (code === 0) return <Sun {...props} />;
  if (code <= 2) return <CloudSun {...props} />;
  if (code === 3) return <Cloud {...props} />;
  if (code === 45 || code === 48) return <CloudFog {...props} />;
  if (code >= 95) return <CloudLightning {...props} />;
  if (code >= 51 && code <= 55) return <CloudDrizzle {...props} />;
  return <CloudRain {...props} />;
}

/** Compact forecast badge shown next to an appointment date. */
export function WeatherChip({ day }: { day?: DayForecast }) {
  const { data: { settings } } = useStore();
  if (!day) return null;
  const wintry = isSnowy(day.code) || isIcy(day.code) || day.snowCm > 0;
  return (
    <span className={`chip ${wintry ? 'bg-frost text-ink' : 'bg-mist text-ink-soft'}`} title={describe(day.code)}>
      <WeatherIcon code={day.code} size={13} />
      {describe(day.code)} · {temp(day.maxC, settings.tempUnit)}/{temp(day.minC, settings.tempUnit)}
    </span>
  );
}

export function transportLabel(t: Transport, personName: (id: string | null) => string) {
  return t.mode === 'caregiver' ? personName(t.driverId) : t.driverName;
}

export function TransportLine({ t }: { t: Transport }) {
  const { data, personName } = useStore();
  const open = useEditor();
  const appt = data.appointments.find((a) => a.id === t.appointmentId);
  const driver = data.people.find((p) => p.id === t.driverId);
  const statusStyle = { confirmed: 'bg-teal-wash text-teal-deep', requested: 'bg-amber-wash text-amber', declined: 'bg-danger/10 text-danger', cancelled: 'bg-mist text-ink-faint line-through' }[t.status];
  return (
    <button onClick={() => open({ type: 'transport', initial: t })} className="flex w-full items-center gap-3 rounded-md py-2 text-left hover:bg-mist/60" aria-label={`Edit ${t.kind} ride with ${transportLabel(t, personName)}`}>
      {driver ? <Avatar person={driver} size={34} /> : <span className="flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full bg-frost text-teal-deep"><Car size={16} aria-hidden /></span>}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
          {transportLabel(t, personName)}
          <span className={`chip ${t.kind === 'backup' ? 'border border-line text-ink-soft' : 'bg-ink/5 text-ink-soft'}`}>{t.kind === 'backup' ? 'Backup' : 'Primary'}</span>
          {isHomeRide(t) && <span className="chip bg-frost text-teal-deep">Ride home</span>}
        </span>
        <span className="block truncate text-xs text-ink-soft">
          {TRANSPORT_MODES.find((m) => m.value === t.mode)?.label} · pickup {t.flexible ? `around ${fmtTime(t.pickupTime, data.settings)} (call when ready)` : fmtTime(t.pickupTime, data.settings)}, {fmtDate(t.pickupTime, data.settings)}{appt ? ` · ${appt.title}` : ''}
        </span>
      </span>
      <span className={`chip ${statusStyle}`}>{RIDE_STATUS[t.status]}</span>
    </button>
  );
}

export function TaskRow({ task, showAssignee = true }: { task: Task; showAssignee?: boolean }) {
  const { data, me, upsert, personName } = useStore();
  const open = useEditor();
  const assignee = data.people.find((p) => p.id === task.assigneeId);
  const done = task.status === 'done';
  const overdue = !done && daysBetween(new Date(), fromYmd(task.due)) < 0;
  const toggle = () => {
    upsert('tasks', { ...task, status: done ? 'open' : 'done', completedAt: done ? null : new Date().toISOString() }, done ? `reopened "${task.title}"` : `completed "${task.title}"`);
    const next = !done && nextRepeat(task, ymd(new Date()));
    // Don't add a second copy if the task is ticked, unticked and ticked again.
    if (next && !data.tasks.some((t) => t.title === next.title && t.due === next.due && t.status === 'open'))
      upsert('tasks', next, `completed "${task.title}". The next one is due ${fmtDate(next.due, data.settings)}`);
  };
  const pending = !done && !!assignee && task.accepted === false;
  const accept = () => upsert('tasks', { ...task, accepted: true }, `accepted "${task.title}"`);
  const decline = () => upsert('tasks', { ...task, assigneeId: null, accepted: undefined }, `can't do "${task.title}". It's an open request again`);
  const askForHelp = () => shareText('Ask for help', `Can anyone help? ${task.title}, by ${fmtDate(task.due, { ...data.settings, dateFormat: 'long' })}.${task.details ? ` ${task.details}` : ''} Let me know if you can.`);
  return (
    <li className="group flex items-center gap-3 py-2">
      <button
        onClick={toggle}
        role="checkbox"
        aria-checked={done}
        aria-label={`Mark "${task.title}" ${done ? 'not done' : 'done'}`}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${done ? 'border-teal bg-teal text-white' : 'border-ink-faint/60 hover:border-teal'}`}
      >
        {done && <Check size={13} strokeWidth={3} className="pop" />}
      </button>
      <button className="min-w-0 flex-1 text-left" onClick={() => open({ type: 'task', initial: task })} aria-label={`Edit task ${task.title}`}>
        <span className={`block text-sm ${done ? 'text-ink-faint line-through' : 'text-ink'}`}>{task.title}</span>
        <span className="block text-xs text-ink-faint">
          {task.repeatDays && <><Repeat size={11} className="mr-0.5 inline align-[-1px]" aria-hidden /><span className="sr-only">Repeats every {task.repeatDays / 7} weeks. </span></>}
          {TASK_CATEGORIES.find((c) => c.value === task.category)?.label} · <span className={overdue ? 'font-medium text-danger' : ''}>{overdue ? 'Overdue, ' : 'Due '}{fmtDate(task.due, data.settings)}</span>
          {showAssignee && <> · {assignee ? (pending ? <span className="text-amber">Waiting for {assignee.name.split(' ')[0]} to accept</span> : personName(assignee.id)) : <span className="text-amber">Open request</span>}</>}
        </span>
      </button>
      {pending && me.id === assignee.id && (
        <span className="flex shrink-0 gap-1">
          <button onClick={accept} className="btn-primary px-2.5 py-1 text-xs" aria-label={`Accept "${task.title}"`}>Accept</button>
          <button onClick={decline} className="btn-ghost px-2 py-1 text-xs" aria-label={`Decline "${task.title}"`}>Can't do it</button>
        </span>
      )}
      {!done && !assignee && (
        <button onClick={askForHelp} className="btn-ghost shrink-0 px-2 py-1 text-xs" aria-label={`Ask for help with "${task.title}" by text or chat`}>
          <Share2 size={14} aria-hidden /> <span className="hidden sm:inline">Ask</span>
        </button>
      )}
      {showAssignee && assignee && <Avatar person={assignee} size={24} />}
    </li>
  );
}

/** Interactive checklist with progress, add/remove items. Used on several pages. */
export function ChecklistCard({ list, compact, showAppointment }: { list: Checklist; compact?: boolean; showAppointment?: boolean }) {
  const { data, upsert } = useStore();
  const [text, setText] = useState('');
  const done = list.items.filter((i) => i.done).length;
  const appt = data.appointments.find((a) => a.id === list.appointmentId);
  const save = (items: Checklist['items'], activity?: string) => upsert('checklists', { ...list, items }, activity);

  function add(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    save([...list.items, { id: uid(), text: text.trim(), done: false }]);
    setText('');
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3 text-sm">
        <span className="text-ink-soft">
          {showAppointment && appt ? <Link to={`/appointments/${appt.id}`} className="underline decoration-line underline-offset-2 hover:text-ink">{appt.title}</Link> : null}
          {showAppointment && appt ? ' · ' : ''}{done} of {list.items.length} done
        </span>
        {list.items.length > 0 && done === list.items.length && <span className="pop chip bg-teal-wash text-teal-deep"><Check size={12} /> All set</span>}
      </div>
      <Progress value={list.items.length ? done / list.items.length : 0} label={`${list.name} progress`} />
      {list.items.length === 0 && <p className="mt-3 text-sm text-ink-faint">No items yet. Add the first one below.</p>}
      <ul className="mt-3 divide-y divide-line/70">
        {list.items.map((item) => (
          <li key={item.id} className="group flex items-center gap-3 py-2">
            <input
              type="checkbox"
              id={`ci-${list.id}-${item.id}`}
              checked={item.done}
              onChange={() => {
                const items = list.items.map((i) => (i.id === item.id ? { ...i, done: !i.done } : i));
                const finished = items.every((i) => i.done) && !list.items.every((i) => i.done);
                save(items, finished ? `finished the checklist "${list.name}"` : undefined);
              }}
              className="h-5 w-5 shrink-0 cursor-pointer accent-[var(--teal)]"
            />
            <label htmlFor={`ci-${list.id}-${item.id}`} className={`flex-1 cursor-pointer text-sm ${item.done ? 'text-ink-faint line-through' : ''}`}>{item.text}</label>
            {!compact && (
              <button className="btn-ghost px-1.5 py-1 opacity-60 group-hover:opacity-100 focus:opacity-100" onClick={() => save(list.items.filter((i) => i.id !== item.id))} aria-label={`Remove "${item.text}"`}>
                <X size={14} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {!compact && (
        <form onSubmit={add} className="mt-2 flex gap-2">
          <label htmlFor={`add-${list.id}`} className="sr-only">Add a checklist item</label>
          <input id={`add-${list.id}`} className="field" placeholder="Add an item" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn-secondary px-3" aria-label="Add item" disabled={!text.trim()}><Plus size={16} /></button>
        </form>
      )}
    </div>
  );
}

export function DeleteIcon({ onClick, label }: { onClick: () => void; label: string }) {
  return <button className="btn-ghost px-1.5 py-1" onClick={onClick} aria-label={label}><Trash2 size={15} /></button>;
}

/** Download appointments as an .ics file, with rides listed in each event's description. */
export function exportToCalendar(data: AppData, appts: Appointment[], personName: (id: string | null) => string, fileName: string) {
  const events = appts.map((appt) => {
    const rides = data.transports.filter((t) => t.appointmentId === appt.id && isActiveRide(t));
    const lines = [
      ...rides.map((r) => `${rideName(r)}: ${transportLabel(r, personName)}, pickup ${new Date(r.pickupTime).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} (${r.status})`),
      ...(appt.notes ? ['', appt.notes] : []),
      '', 'Added from WarmPath',
    ];
    return { appt, description: lines.join('\n') };
  });
  downloadFile(fileName, toIcs(events), 'text/calendar');
}

/** Compact "Ready" / "2 to arrange" badge; the missing items are listed for screen readers and on hover. */
export function ReadinessChip({ items }: { items: ReadinessItem[] }) {
  const missing = items.filter((i) => !i.ok);
  if (!missing.length) return <span className="chip bg-teal-wash text-teal-deep"><Check size={12} aria-hidden /> Ready</span>;
  const text = `Still to arrange: ${missing.map((i) => i.label.toLowerCase() + (i.state === 'waiting' ? ' (waiting for confirmation)' : '')).join(', ')}`;
  return <span className="chip bg-amber-wash text-amber" title={text}>{missing.length} to arrange<span className="sr-only">. {text}</span></span>;
}

/** Full readiness list for an appointment page. */
const ORDER = { done: 0, waiting: 1, missing: 2 } as const;

export function ReadinessList({ items }: { items: ReadinessItem[] }) {
  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <p className="text-sm font-semibold">Ready: {items.filter((i) => i.ok).length} of {items.length}</p>
        {/* One segment per item: filled, striped (waiting) or empty */}
        <div aria-hidden className="flex flex-1 gap-1">
          {[...items].sort((x, y) => ORDER[x.state] - ORDER[y.state]).map((i) => <span key={i.label} className={`h-1.5 flex-1 rounded-full ${i.state === 'done' ? 'bg-teal' : i.state === 'waiting' ? 'ready-waiting' : 'bg-line'}`} />)}
        </div>
      </div>
      <ul className="flex flex-wrap gap-2 text-sm" aria-label="Readiness">
        {items.map((i) => (
          <li key={i.label} className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 ${i.state === 'done' ? 'bg-teal-wash text-teal-deep' : i.state === 'waiting' ? 'bg-amber-wash font-medium text-amber' : 'border border-dashed border-amber/60 font-medium text-amber'}`}>
            {i.state === 'done' ? <Check size={14} aria-hidden /> : i.state === 'waiting' ? <Clock size={13} aria-hidden /> : <span className="h-3 w-3 rounded-full border-2 border-current" aria-hidden />}
            {i.label}{i.state === 'waiting' && <span className="font-normal opacity-90"> · waiting for confirmation</span>}<span className="sr-only">{i.state === 'done' ? ': done' : i.state === 'waiting' ? '' : ': not yet'}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Fixed positions so the flakes don't jump around on re-render.
const FLAKES = Array.from({ length: 18 }, (_, i) => ({ left: (i * 37) % 100, size: 3 + (i % 3), dur: 6 + (i % 5) * 1.3, delay: -((i * 1.7) % 9), drift: (i % 2 ? 1 : -1) * (6 + (i % 4) * 4) }));

/** Decorative snowfall for cards about a day with snow in the forecast. Hidden with Reduce motion or High contrast. */
export function Snowfall() {
  return (
    <div className="snowfall" aria-hidden>
      {FLAKES.map((f, i) => (
        <span key={i} style={{ left: `${f.left}%`, width: f.size, height: f.size, animationDuration: `${f.dur}s`, animationDelay: `${f.delay}s`, opacity: 0.55, ['--drift' as string]: `${f.drift}px` }} />
      ))}
    </div>
  );
}
