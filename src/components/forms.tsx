import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Appointment, Task, TaskCategory, Transport, TransportMode } from '../types';
import { useStore } from '../store/AppStore';
import { repeatStarts, toLocalInput, uid, ymd } from '../utils/date';
import { ConfirmDelete, Field } from './ui';
import { isAvailableAt } from '../utils/availability';

export const TASK_CATEGORIES: { value: TaskCategory; label: string }[] = [
  { value: 'transport', label: 'Transportation' },
  { value: 'grocery', label: 'Groceries' },
  { value: 'meal', label: 'Meals' },
  { value: 'errand', label: 'Errand' },
  { value: 'household', label: 'Household / snow clearing' },
  { value: 'paperwork', label: 'Paperwork' },
  { value: 'other', label: 'Other' },
];

export const TRANSPORT_MODES: { value: TransportMode; label: string }[] = [
  { value: 'caregiver', label: 'Caregiver drives' },
  { value: 'rideshare', label: 'Taxi / rideshare' },
  { value: 'transit', label: 'Public transit / paratransit' },
  { value: 'volunteer', label: 'Volunteer driver program' },
  { value: 'shuttle', label: 'Clinic shuttle' },
  { value: 'other', label: 'Other' },
];

type Errors = Record<string, string>;

function FormActions({ onCancel, onDelete, submitLabel }: { onCancel: () => void; onDelete?: () => void; submitLabel: string }) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
      <div>{onDelete && <ConfirmDelete onConfirm={onDelete} />}</div>
      <div className="flex gap-2">
        <button type="button" className="btn-secondary" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn-primary">{submitLabel}</button>
      </div>
    </div>
  );
}

// ───────────────────────── Appointment ─────────────────────────

export const PHONE_RE = /^[\d\s()+.-]{7,20}$/;

export function AppointmentForm({ initial, defaultStart: presetStart, onDone }: { initial?: Appointment; defaultStart?: string; onDone: (savedId?: string) => void }) {
  const { upsert, remove } = useStore();
  const defaultStart = new Date();
  defaultStart.setDate(defaultStart.getDate() + 1);
  defaultStart.setHours(10, 0, 0, 0);
  const [f, setF] = useState({
    title: initial?.title ?? '',
    clinic: initial?.clinic ?? '',
    location: initial?.location ?? '',
    start: toLocalInput(initial?.start ?? presetStart ?? defaultStart.toISOString()),
    clinicPhone: initial?.clinicPhone ?? '',
    repeatWeeks: '0',
    repeatCount: '4',
    durationMin: String(initial?.durationMin ?? 60),
    notes: initial?.notes ?? '',
    questions: initial?.questions.length ? initial.questions : [''],
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: keyof typeof f, v: string | string[]) => setF((x) => ({ ...x, [k]: v }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const er: Errors = {};
    if (!f.title.trim()) er.title = 'Give the appointment a name.';
    if (!f.start || isNaN(new Date(f.start).getTime())) er.start = 'Choose a valid date and time.';
    const dur = Number(f.durationMin);
    if (!Number.isFinite(dur) || dur < 5 || dur > 720) er.durationMin = 'Duration must be between 5 and 720 minutes.';
    if (!f.location.trim()) er.location = 'Add an address so rides can be planned.';
    if (f.clinicPhone.trim() && !PHONE_RE.test(f.clinicPhone.trim())) er.clinicPhone = 'Use digits, spaces and ( ) + - only.';
    const weeks = Number(f.repeatWeeks);
    const count = Number(f.repeatCount);
    if (weeks && (!Number.isInteger(count) || count < 2 || count > 12)) er.repeatCount = 'Choose between 2 and 12 appointments.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const appt: Appointment = {
      id: initial?.id ?? uid(),
      title: f.title.trim(),
      clinic: f.clinic.trim(),
      location: f.location.trim(),
      start: new Date(f.start).toISOString(),
      durationMin: dur,
      notes: f.notes.trim(),
      questions: f.questions.map((q) => q.trim()).filter(Boolean),
      status: initial?.status ?? 'scheduled',
      clinicPhone: f.clinicPhone.trim(),
    };
    if (!initial && weeks) {
      // Treatment cycles: one record per visit, each editable on its own afterwards.
      repeatStarts(appt.start, weeks, count).forEach((start, i) =>
        upsert('appointments', { ...appt, id: i ? uid() : appt.id, start }, i ? undefined : `added ${count} repeating appointments "${appt.title}"`));
      onDone(appt.id);
      return;
    }
    upsert('appointments', appt, initial ? `updated "${appt.title}"` : `added appointment "${appt.title}"`);
    onDone(appt.id);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Appointment name" htmlFor="a-title" error={errors.title}>
        <input id="a-title" className="field" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Infusion appointment" autoFocus />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date and time" htmlFor="a-start" error={errors.start}>
          <input id="a-start" type="datetime-local" className="field" value={f.start} onChange={(e) => set('start', e.target.value)} />
        </Field>
        <Field label="Duration (minutes)" htmlFor="a-dur" error={errors.durationMin}>
          <input id="a-dur" type="number" min={5} max={720} className="field" value={f.durationMin} onChange={(e) => set('durationMin', e.target.value)} />
        </Field>
      </div>
      <Field label="Clinic or department" htmlFor="a-clinic">
        <input id="a-clinic" className="field" value={f.clinic} onChange={(e) => set('clinic', e.target.value)} placeholder="Optional" />
      </Field>
      <Field label="Address" htmlFor="a-loc" error={errors.location}>
        <input id="a-loc" className="field" value={f.location} onChange={(e) => set('location', e.target.value)} placeholder="Street, suite, city" />
      </Field>
      <Field label="Clinic phone" htmlFor="a-phone" error={errors.clinicPhone} hint="Handy for weather closures or running late. Optional.">
        <input id="a-phone" type="tel" className="field" value={f.clinicPhone} onChange={(e) => set('clinicPhone', e.target.value)} />
      </Field>
      {!initial && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Repeats" htmlFor="a-rep" hint="For treatment cycles that follow a schedule.">
            <select id="a-rep" className="field" value={f.repeatWeeks} onChange={(e) => set('repeatWeeks', e.target.value)}>
              <option value="0">Does not repeat</option>
              <option value="1">Every week</option>
              <option value="2">Every 2 weeks</option>
              <option value="3">Every 3 weeks</option>
              <option value="4">Every 4 weeks</option>
            </select>
          </Field>
          {f.repeatWeeks !== '0' && (
            <Field label="Number of appointments" htmlFor="a-count" error={errors.repeatCount}>
              <input id="a-count" type="number" min={2} max={12} className="field" value={f.repeatCount} onChange={(e) => set('repeatCount', e.target.value)} />
            </Field>
          )}
        </div>
      )}
      <Field label="Notes" htmlFor="a-notes" hint="Practical details: check-in, parking, what to bring.">
        <textarea id="a-notes" rows={3} className="field" value={f.notes} onChange={(e) => set('notes', e.target.value)} />
      </Field>
      <fieldset>
        <legend className="label">Questions for the healthcare team</legend>
        <div className="space-y-2">
          {f.questions.map((q, i) => (
            <div key={i} className="flex gap-2">
              <input
                aria-label={`Question ${i + 1}`}
                className="field"
                value={q}
                onChange={(e) => set('questions', f.questions.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder="Type a question"
              />
              <button type="button" className="btn-ghost px-2" aria-label={`Remove question ${i + 1}`} onClick={() => set('questions', f.questions.length > 1 ? f.questions.filter((_, j) => j !== i) : [''])}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-ghost mt-2 px-2" onClick={() => set('questions', [...f.questions, ''])}><Plus size={16} /> Add question</button>
      </fieldset>
      <FormActions
        onCancel={() => onDone()}
        submitLabel={initial ? 'Save changes' : 'Add appointment'}
        onDelete={initial ? () => { remove('appointments', initial.id, `deleted appointment "${initial.title}"`); onDone(); } : undefined}
      />
    </form>
  );
}

// ───────────────────────── Task ─────────────────────────

export function TaskForm({ initial, defaults, onDone }: { initial?: Task; defaults?: Partial<Task>; onDone: () => void }) {
  const { data, upsert, remove, me } = useStore();
  const base = { ...defaults, ...initial };
  const [f, setF] = useState({
    title: base.title ?? '',
    details: base.details ?? '',
    category: base.category ?? ('other' as TaskCategory),
    assigneeId: base.assigneeId ?? '',
    due: base.due ?? ymd(new Date()),
    appointmentId: base.appointmentId ?? '',
    repeatDays: String(base.repeatDays ?? 0),
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const caregivers = data.people.filter((p) => p.role === 'caregiver');
  const upcoming = data.appointments.filter((a) => a.status === 'scheduled').sort((a, b) => a.start.localeCompare(b.start));

  function submit(e: FormEvent) {
    e.preventDefault();
    const er: Errors = {};
    if (!f.title.trim()) er.title = 'Describe the task.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f.due)) er.due = 'Choose a due date.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const task: Task = {
      id: initial?.id ?? uid(),
      title: f.title.trim(),
      details: f.details.trim(),
      category: f.category,
      assigneeId: f.assigneeId || null,
      due: f.due,
      appointmentId: f.appointmentId || null,
      status: initial?.status ?? 'open',
      createdBy: initial?.createdBy ?? me.id,
      completedAt: initial?.completedAt ?? null,
      ...(Number(f.repeatDays) ? { repeatDays: Number(f.repeatDays) } : {}),
    };
    const who = data.people.find((p) => p.id === task.assigneeId)?.name;
    const assignedChanged = task.assigneeId && task.assigneeId !== initial?.assigneeId;
    upsert('tasks', task, assignedChanged ? `assigned "${task.title}" to ${who}` : initial ? `updated task "${task.title}"` : `added task "${task.title}"`);
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Task" htmlFor="t-title" error={errors.title}>
        <input id="t-title" className="field" value={f.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Clear snow from the driveway" autoFocus />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type of help" htmlFor="t-cat">
          <select id="t-cat" className="field" value={f.category} onChange={(e) => set('category', e.target.value)}>
            {TASK_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </Field>
        <Field label="Due" htmlFor="t-due" error={errors.due}>
          <input id="t-due" type="date" className="field" value={f.due} onChange={(e) => set('due', e.target.value)} />
        </Field>
      </div>
      <Field label="Repeats" htmlFor="t-repeat" hint="When a repeating task is marked done, the next one is added automatically.">
        <select id="t-repeat" className="field" value={f.repeatDays} onChange={(e) => set('repeatDays', e.target.value)}>
          <option value="0">Does not repeat</option>
          <option value="7">Every week</option>
          <option value="14">Every 2 weeks</option>
          <option value="28">Every 4 weeks</option>
        </select>
      </Field>
      <Field label="Assign to" htmlFor="t-who" hint="Leave unassigned to post it as an open request.">
        <select id="t-who" className="field" value={f.assigneeId} onChange={(e) => set('assigneeId', e.target.value)}>
          <option value="">Unassigned (open request)</option>
          {caregivers.map((c) => <option key={c.id} value={c.id}>{c.name} · {c.relation}</option>)}
        </select>
      </Field>
      <Field label="Related appointment" htmlFor="t-appt">
        <select id="t-appt" className="field" value={f.appointmentId} onChange={(e) => set('appointmentId', e.target.value)}>
          <option value="">None</option>
          {upcoming.map((a) => <option key={a.id} value={a.id}>{a.title} · {new Date(a.start).toLocaleDateString()}</option>)}
        </select>
      </Field>
      <Field label="Details" htmlFor="t-details">
        <textarea id="t-details" rows={2} className="field" value={f.details} onChange={(e) => set('details', e.target.value)} placeholder="Optional" />
      </Field>
      <FormActions
        onCancel={onDone}
        submitLabel={initial ? 'Save changes' : 'Add task'}
        onDelete={initial ? () => { remove('tasks', initial.id, `deleted task "${initial.title}"`); onDone(); } : undefined}
      />
    </form>
  );
}

// ───────────────────────── Transportation ─────────────────────────

export function TransportForm({ initial, defaults, onDone }: { initial?: Transport; defaults?: Partial<Transport>; onDone: () => void }) {
  const { data, upsert, remove } = useStore();
  const base = { ...defaults, ...initial };
  const appt = data.appointments.find((a) => a.id === base.appointmentId);
  const suggestedPickup = appt ? new Date(new Date(appt.start).getTime() - 60 * 60000).toISOString() : new Date().toISOString();
  const [f, setF] = useState({
    appointmentId: base.appointmentId ?? '',
    kind: base.kind ?? ('primary' as Transport['kind']),
    mode: base.mode ?? ('caregiver' as TransportMode),
    driverId: base.driverId ?? '',
    driverName: base.driverName ?? '',
    pickupTime: toLocalInput(base.pickupTime ?? suggestedPickup),
    pickupAddress: base.pickupAddress ?? 'Home',
    notes: base.notes ?? '',
    status: base.status ?? ('requested' as Transport['status']),
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const drivers = data.people.filter((p) => p.role === 'caregiver');
  const upcoming = data.appointments.filter((a) => a.status === 'scheduled' || a.id === base.appointmentId).sort((a, b) => a.start.localeCompare(b.start));

  // Compare the pickup time with each caregiver's weekly availability.
  const pickupIso = f.pickupTime && !isNaN(new Date(f.pickupTime).getTime()) ? new Date(f.pickupTime).toISOString() : '';
  const chosen = drivers.find((d) => d.id === f.driverId);
  const freeDrivers = drivers.filter((d) => d.canDrive && isAvailableAt(d, pickupIso));
  const driverHint = !chosen || !pickupIso ? (freeDrivers.length ? `Available at that time: ${freeDrivers.map((d) => d.name.split(' ')[0]).join(', ')}` : undefined)
    : isAvailableAt(chosen, pickupIso) ? `${chosen.name.split(' ')[0]} is usually available then.`
    : `Outside ${chosen.name.split(' ')[0]}'s usual availability. Check with them first.`;

  function onAppointmentChange(id: string) {
    const a = data.appointments.find((x) => x.id === id);
    setF((x) => ({ ...x, appointmentId: id, pickupTime: a ? toLocalInput(new Date(new Date(a.start).getTime() - 60 * 60000).toISOString()) : x.pickupTime }));
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    const er: Errors = {};
    if (!f.appointmentId) er.appointmentId = 'Choose the appointment this ride is for.';
    if (f.mode === 'caregiver' && !f.driverId) er.driverId = 'Choose who is driving.';
    if (f.mode !== 'caregiver' && !f.driverName.trim()) er.driverName = 'Name the service or driver, e.g. "City paratransit".';
    if (!f.pickupTime || isNaN(new Date(f.pickupTime).getTime())) er.pickupTime = 'Choose a pickup time.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const t: Transport = {
      id: initial?.id ?? uid(),
      appointmentId: f.appointmentId,
      kind: f.kind,
      mode: f.mode,
      driverId: f.mode === 'caregiver' ? f.driverId : null,
      driverName: f.mode === 'caregiver' ? '' : f.driverName.trim(),
      pickupTime: new Date(f.pickupTime).toISOString(),
      pickupAddress: f.pickupAddress.trim() || 'Home',
      notes: f.notes.trim(),
      status: f.status,
    };
    const apptTitle = data.appointments.find((a) => a.id === t.appointmentId)?.title ?? 'an appointment';
    upsert('transports', t, initial ? `updated a ride for "${apptTitle}"` : `added a ${t.kind} ride for "${apptTitle}"`);
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Appointment" htmlFor="r-appt" error={errors.appointmentId}>
        <select id="r-appt" className="field" value={f.appointmentId} onChange={(e) => onAppointmentChange(e.target.value)}>
          <option value="">Choose an appointment</option>
          {upcoming.map((a) => <option key={a.id} value={a.id}>{a.title} · {new Date(a.start).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</option>)}
        </select>
      </Field>
      <fieldset>
        <legend className="label">Plan type</legend>
        <div className="grid grid-cols-2 gap-2">
          {(['primary', 'backup'] as const).map((k) => (
            <label key={k} className={`cursor-pointer rounded-md border px-3 py-2.5 text-sm ${f.kind === k ? 'border-teal bg-teal-wash' : 'border-line'}`}>
              <input type="radio" name="kind" className="sr-only" checked={f.kind === k} onChange={() => set('kind', k)} />
              <span className="font-medium">{k === 'primary' ? 'Primary ride' : 'Backup ride'}</span>
              <span className="block text-xs text-ink-soft">{k === 'primary' ? 'The main plan' : 'If the main plan falls through'}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="How" htmlFor="r-mode">
          <select id="r-mode" className="field" value={f.mode} onChange={(e) => set('mode', e.target.value)}>
            {TRANSPORT_MODES.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
        </Field>
        {f.mode === 'caregiver' ? (
          <Field label="Driver" htmlFor="r-driver" error={errors.driverId} hint={driverHint}>
            <select id="r-driver" className="field" value={f.driverId} onChange={(e) => set('driverId', e.target.value)}>
              <option value="">Choose a caregiver</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}{isAvailableAt(d, pickupIso) ? ' · available then' : ''}{d.canDrive ? '' : ' (not usually driving)'}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="Service or driver name" htmlFor="r-name" error={errors.driverName}>
            <input id="r-name" className="field" value={f.driverName} onChange={(e) => set('driverName', e.target.value)} placeholder="e.g. Metro Mobility" />
          </Field>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Pickup time" htmlFor="r-time" error={errors.pickupTime}>
          <input id="r-time" type="datetime-local" className="field" value={f.pickupTime} onChange={(e) => set('pickupTime', e.target.value)} />
        </Field>
        <Field label="Status" htmlFor="r-status">
          <select id="r-status" className="field" value={f.status} onChange={(e) => set('status', e.target.value)}>
            <option value="requested">Requested</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </Field>
      </div>
      <Field label="Pickup address" htmlFor="r-addr">
        <input id="r-addr" className="field" value={f.pickupAddress} onChange={(e) => set('pickupAddress', e.target.value)} />
      </Field>
      <Field label="Notes" htmlFor="r-notes">
        <textarea id="r-notes" rows={2} className="field" value={f.notes} onChange={(e) => set('notes', e.target.value)} placeholder="e.g. Call 15 minutes before arriving" />
      </Field>
      <FormActions
        onCancel={onDone}
        submitLabel={initial ? 'Save changes' : f.kind === 'backup' ? 'Save backup plan' : 'Save ride'}
        onDelete={initial ? () => { remove('transports', initial.id, 'removed a ride'); onDone(); } : undefined}
      />
    </form>
  );
}
