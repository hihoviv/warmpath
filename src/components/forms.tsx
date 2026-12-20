import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { Appointment, Task, TaskCategory, Transport, TransportMode } from '../types';
import { useStore } from '../store/AppStore';
import { addDays, fmtDate, fmtTime, repeatStarts, toLocalInput, uid, ymd } from '../utils/date';
import { shiftRides } from '../store/records';
import { ConfirmDelete, Field } from './ui';
import { isAvailableAt, isAvailableBetween, overlaps, tripWindow } from '../utils/availability';
import { isActiveRide, rideName } from '../services/rides';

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

export function AppointmentForm({ initial, copyFrom, defaultStart: presetStart, onDone }: { initial?: Appointment; copyFrom?: Appointment; defaultStart?: string; onDone: (savedId?: string) => void }) {
  const { data, upsert, remove } = useStore();
  const defaultStart = new Date();
  defaultStart.setDate(defaultStart.getDate() + 1);
  defaultStart.setHours(10, 0, 0, 0);
  const src = initial ?? copyFrom; // a copy starts with the same details, one week later
  const copyStart = copyFrom && addDays(new Date(copyFrom.start), 7).toISOString();
  const [f, setF] = useState({
    title: src?.title ?? '',
    clinic: src?.clinic ?? '',
    location: src?.location ?? '',
    start: toLocalInput(initial?.start ?? copyStart ?? presetStart ?? defaultStart.toISOString()),
    clinicPhone: src?.clinicPhone ?? '',
    repeatWeeks: '0',
    repeatCount: '4',
    durationMin: String(src?.durationMin ?? 60),
    notes: src?.notes ?? '',
    questions: initial?.questions.length ? initial.questions : [''],
    noQuestions: initial?.noQuestions ?? false,
    applyToSeries: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: keyof typeof f, v: string | string[] | boolean) => setF((x) => ({ ...x, [k]: v }));

  // Saved clinics: every distinct place already used, so it isn't typed again.
  const clinics = [...new Map(data.appointments.filter((a) => a.location).map((a) => [`${a.clinic}|${a.location}`, a])).values()];
  const laterInSeries = initial?.seriesId
    ? data.appointments.filter((a) => a.seriesId === initial.seriesId && a.id !== initial.id && a.start > initial.start && a.status === 'scheduled')
    : [];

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
      ...(f.noQuestions ? { noQuestions: true } : {}),
      ...(initial?.seriesId ? { seriesId: initial.seriesId } : {}),
    };
    if (!initial && weeks) {
      // Treatment cycles: one record per visit, linked by a series id so they can be edited together later.
      const seriesId = uid();
      repeatStarts(appt.start, weeks, count).forEach((start, i) =>
        upsert('appointments', { ...appt, id: i ? uid() : appt.id, start, seriesId }, i ? undefined : `added ${count} repeating appointments "${appt.title}"`));
      onDone(appt.id);
      return;
    }
    const moved = initial ? new Date(appt.start).getTime() - new Date(initial.start).getTime() : 0;
    if (moved && initial?.status === 'postponed') appt.status = 'scheduled'; // a new date ends the postponement
    upsert('appointments', appt, !initial ? `added appointment "${appt.title}"` : moved ? `rescheduled "${appt.title}" to ${fmtDate(appt.start, data.settings)}, ${fmtTime(appt.start, data.settings)}` : `updated "${appt.title}"`);
    shiftRides(data.transports, appt.id, moved).forEach((t) => upsert('transports', t));
    if (f.applyToSeries) {
      const t = new Date(appt.start);
      for (const other of laterInSeries) {
        const start = new Date(other.start);
        start.setHours(t.getHours(), t.getMinutes(), 0, 0); // same time of day, own date
        const iso = start.toISOString();
        upsert('appointments', { ...other, title: appt.title, clinic: appt.clinic, location: appt.location, clinicPhone: appt.clinicPhone, durationMin: appt.durationMin, notes: appt.notes, start: iso });
        shiftRides(data.transports, other.id, start.getTime() - new Date(other.start).getTime()).forEach((r) => upsert('transports', r));
      }
      upsert('appointments', appt, `updated "${appt.title}" and ${laterInSeries.length} later visits in the series`);
    }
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
      {!initial && clinics.length > 0 && (
        <Field label="Saved clinic" htmlFor="a-saved" hint="Fills in the clinic, address and phone from an earlier appointment.">
          <select id="a-saved" className="field" value="" onChange={(e) => { const c = clinics[Number(e.target.value)]; if (c) setF((x) => ({ ...x, clinic: c.clinic, location: c.location, clinicPhone: c.clinicPhone ?? '' })); }}>
            <option value="">Choose a saved clinic…</option>
            {clinics.map((c, i) => <option key={i} value={i}>{c.clinic || c.location}{c.clinic ? ` · ${c.location}` : ''}</option>)}
          </select>
        </Field>
      )}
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
        <label className="mt-1 flex items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" className="h-4 w-4 accent-[var(--teal)]" checked={f.noQuestions} onChange={(e) => set('noQuestions', e.target.checked)} />
          No questions this time
        </label>
      </fieldset>
      {laterInSeries.length > 0 && (
        <label className="flex items-start gap-2 rounded-md bg-mist p-3 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--teal)]" checked={f.applyToSeries} onChange={(e) => set('applyToSeries', e.target.checked)} />
          <span>Also apply to the {laterInSeries.length} later {laterInSeries.length === 1 ? 'visit' : 'visits'} in this series
            <span className="block text-xs text-ink-soft">Name, clinic, address, phone, duration, notes and time of day. Each visit keeps its own date and questions.</span></span>
        </label>
      )}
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
    // Assigning someone else asks them to accept; assigning yourself is an acceptance.
    if (assignedChanged) task.accepted = task.assigneeId === me.id;
    else if (initial?.accepted !== undefined && task.assigneeId) task.accepted = initial.accepted;
    upsert('tasks', task, assignedChanged ? (task.accepted ? `took on "${task.title}"` : `asked ${who} to do "${task.title}"`) : initial ? `updated task "${task.title}"` : `added task "${task.title}"`);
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
    direction: base.direction ?? ('there' as 'there' | 'home'),
    flexible: base.flexible ?? false,
  });
  const [errors, setErrors] = useState<Errors>({});
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));
  const drivers = data.people.filter((p) => p.role === 'caregiver');
  const upcoming = data.appointments.filter((a) => a.status === 'scheduled' || a.id === base.appointmentId).sort((a, b) => a.start.localeCompare(b.start));

  // Compare the pickup time with each caregiver's weekly availability.
  const pickupIso = f.pickupTime && !isNaN(new Date(f.pickupTime).getTime()) ? new Date(f.pickupTime).toISOString() : '';
  const chosen = drivers.find((d) => d.id === f.driverId);
  const freeDrivers = drivers.filter((d) => d.canDrive && isAvailableAt(d, pickupIso));
  // Check the whole trip, not just the pickup moment, and look for the driver's other rides at the same time.
  const tripAppt = data.appointments.find((a) => a.id === f.appointmentId);
  const trip = pickupIso ? tripWindow(pickupIso, f.direction, tripAppt?.start) : null;
  const clash = chosen && trip ? data.transports.find((t) => t.id !== initial?.id && t.driverId === chosen.id && isActiveRide(t)
    && overlaps(trip, tripWindow(t.pickupTime, t.direction, data.appointments.find((a) => a.id === t.appointmentId)?.start))) : undefined;
  const first = chosen?.name.split(' ')[0];
  const span = trip ? `${fmtTime(trip.start, data.settings)}–${fmtTime(trip.end, data.settings)}` : '';
  const driverHint = !chosen || !trip ? (freeDrivers.length ? `Available at that time: ${freeDrivers.map((d) => d.name.split(' ')[0]).join(', ')}` : undefined)
    : [
      isAvailableBetween(chosen, trip.start, trip.end) ? `${first} is usually available for the whole trip (${span}).` : `Outside ${first}'s usual availability for the whole trip (${span}). Check with them first.`,
      clash ? `${first} already has a ride then${data.appointments.find((a) => a.id === clash.appointmentId) ? ` (${data.appointments.find((a) => a.id === clash.appointmentId)!.title})` : ''}.` : '',
    ].filter(Boolean).join(' ');

  // A ride home starts at the clinic when the visit ends.
  function onDirectionChange(dir: 'there' | 'home') {
    const a = data.appointments.find((x) => x.id === f.appointmentId);
    setF((x) => ({
      ...x, direction: dir,
      ...(a && !initial ? {
        pickupTime: toLocalInput(dir === 'home' ? new Date(new Date(a.start).getTime() + a.durationMin * 60000).toISOString() : new Date(new Date(a.start).getTime() - 60 * 60000).toISOString()),
        pickupAddress: dir === 'home' ? a.location : 'Home',
      } : {}),
    }));
  }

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
      direction: f.direction,
      ...(f.direction === 'home' && f.flexible ? { flexible: true } : {}),
    };
    const apptTitle = data.appointments.find((a) => a.id === t.appointmentId)?.title ?? 'an appointment';
    upsert('transports', t, initial ? `updated a ride for "${apptTitle}"` : `added a ${rideName(t).toLowerCase()} for "${apptTitle}"`);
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
        <legend className="label">Trip</legend>
        <div className="grid grid-cols-2 gap-2">
          {(['there', 'home'] as const).map((k) => (
            <label key={k} className={`cursor-pointer rounded-md border px-3 py-2.5 text-sm ${f.direction === k ? 'border-teal bg-teal-wash' : 'border-line'}`}>
              <input type="radio" name="direction" className="sr-only" checked={f.direction === k} onChange={() => onDirectionChange(k)} />
              <span className="font-medium">{k === 'there' ? 'To the appointment' : 'Home afterward'}</span>
              <span className="block text-xs text-ink-soft">{k === 'there' ? 'Pickup before the visit' : 'Pickup when the visit ends'}</span>
            </label>
          ))}
        </div>
      </fieldset>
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
        <Field label={f.direction === 'home' && f.flexible ? 'Expected pickup time' : 'Pickup time'} htmlFor="r-time" error={errors.pickupTime}>
          <input id="r-time" type="datetime-local" className="field" value={f.pickupTime} onChange={(e) => set('pickupTime', e.target.value)} />
        </Field>
        <Field label="Status" htmlFor="r-status">
          <select id="r-status" className="field" value={f.status} onChange={(e) => set('status', e.target.value)}>
            <option value="requested">Requested</option>
            <option value="confirmed">Confirmed</option>
            <option value="declined">Driver unavailable</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </Field>
      </div>
      {f.direction === 'home' && (
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--teal)]" checked={f.flexible} onChange={(e) => set('flexible', e.target.checked)} />
          <span>Flexible pickup: the patient calls when the visit is over<span className="block text-xs text-ink-soft">Visits often run long. The time above is only an estimate.</span></span>
        </label>
      )}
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
