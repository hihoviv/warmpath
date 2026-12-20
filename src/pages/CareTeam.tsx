import { useState, type FormEvent } from 'react';
import { Car, Hand, Phone, Plus, Send, ShoppingBasket, Snowflake, Soup, UserPlus, Users } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Availability, Person, TaskCategory } from '../types';
import { useStore } from '../store/AppStore';
import { useEditor } from '../components/Editors';
import { Avatar, ConfirmDelete, Empty, Field, Modal, PageHeader, Section, Segmented } from '../components/ui';
import { TaskRow } from '../components/shared';
import { PHONE_RE } from '../components/forms';
import { addDays, fmtTime, fromYmd, relDay, smsHref, telHref, uid, WEEKDAYS, ymd } from '../utils/date';
import { agendaToText, buildAgenda } from '../services/agenda';
import { shareText } from '../services/share';

const COLORS = ['#5B7DB1', '#B07A4F', '#8A6BA8', '#4F8A6B', '#A8566B', '#6B7F8A'];

const QUICK: { label: string; category: TaskCategory; title: string; icon: typeof Car }[] = [
  { label: 'Ride', category: 'transport', title: 'Ride to an appointment', icon: Car },
  { label: 'Groceries', category: 'grocery', title: 'Pick up groceries', icon: ShoppingBasket },
  { label: 'Meal', category: 'meal', title: 'Bring a meal', icon: Soup },
  { label: 'Snow clearing', category: 'household', title: 'Clear snow from the walkway', icon: Snowflake },
];

export function CareTeam() {
  const { data, me, upsert, personName } = useStore();
  const open = useEditor();
  const [editing, setEditing] = useState<Person | 'new' | null>(null);
  const [who, setWho] = useState<string>('all');
  const [status, setStatus] = useState<'open' | 'done' | 'all'>('open');
  const s = data.settings;
  const caregivers = data.people.filter((p) => p.role === 'caregiver');

  const tasks = data.tasks
    .filter((t) => (status === 'all' || t.status === status) && (who === 'all' || (who === 'none' ? !t.assigneeId : t.assigneeId === who)))
    .sort((a, b) => a.due.localeCompare(b.due));
  const openRequests = data.tasks.filter((t) => t.status === 'open' && !t.assigneeId);

  const chart = caregivers.map((c) => ({
    name: c.name.split(' ')[0],
    Open: data.tasks.filter((t) => t.assigneeId === c.id && t.status === 'open').length,
    Done: data.tasks.filter((t) => t.assigneeId === c.id && t.status === 'done').length,
  }));

  const weekStart = addDays(new Date(), -new Date().getDay());
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Nothing syncs between devices, so each helper can be sent their own list as a message.
  const sendWeek = (c: Person) => {
    const days = buildAgenda(data, new Date(), 7, c.id, personName);
    const text = agendaToText(days, `Hi ${c.name.split(' ')[0]}, here is what you're helping with this week:`, (iso) => fmtTime(iso, data.settings),
      (d) => fromYmd(d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }));
    shareText(`${c.name.split(' ')[0]}'s week`, text, {
      phones: data.people.map((p) => p.phone),
      addresses: [...data.appointments.map((a) => a.location), ...data.transports.map((t) => t.pickupAddress).filter((x) => x !== 'Home')],
    });
  };

  return (
    <div>
      <PageHeader eyebrow="Care team" title={me.role === 'caregiver' ? `Helping out, ${me.name.split(' ')[0]}` : 'Your circle of help'}>
        <button className="btn-secondary" onClick={() => setEditing('new')}><UserPlus size={16} /> Add caregiver</button>
        <button className="btn-primary" onClick={() => open({ type: 'task' })}><Plus size={16} /> New task</button>
      </PageHeader>

      <section aria-label="Request help" className="card rise mb-5 flex flex-wrap items-center gap-3 p-4">
        <p className="mr-2 text-sm font-medium">{me.role === 'patient' ? 'Ask for help with:' : 'Post a task for:'}</p>
        {QUICK.map((q) => (
          <button key={q.label} className="btn-secondary" onClick={() => open({ type: 'task', defaults: { category: q.category, title: q.title } })}>
            <q.icon size={16} className="text-teal" aria-hidden /> {q.label}
          </button>
        ))}
      </section>

      {me.role === 'caregiver' && openRequests.length > 0 && (
        <section aria-label="Open requests" className="rise mb-5 rounded-lg border border-amber/30 bg-amber-wash/50 p-5">
          <h2 className="mb-3 flex items-center gap-2 font-sans text-sm font-semibold"><Hand size={16} aria-hidden /> Open requests you could take</h2>
          <ul className="space-y-2">
            {openRequests.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-card px-4 py-2.5">
                <span className="text-sm"><span className="font-medium">{t.title}</span> <span className="text-ink-faint">· {relDay(t.due)}</span></span>
                <button className="btn-primary py-1.5" onClick={() => upsert('tasks', { ...t, assigneeId: me.id, accepted: true }, `volunteered for "${t.title}"`)}>I'll do it</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Section title="Caregivers" className="xl:col-span-3">
          {caregivers.length === 0 ? <Empty icon={<Users size={18} />} title="No caregivers yet"><button className="btn-secondary mt-3" onClick={() => setEditing('new')}>Add the first one</button></Empty> : (
            <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {caregivers.map((c) => {
                const open = data.tasks.filter((t) => t.assigneeId === c.id && t.status === 'open').length;
                return (
                  <li key={c.id} className="card-hover relative overflow-hidden rounded-xl border border-line bg-card p-4 pt-5">
                    <span aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${c.color}, color-mix(in srgb, ${c.color} 30%, transparent))` }} />
                    <div className="flex items-start gap-3">
                      <Avatar person={c} size={42} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{c.name}{c.id === me.id && <span className="ml-1.5 text-xs text-ink-faint">(you)</span>}</p>
                        <p className="text-sm text-ink-soft">{c.relation}{c.canDrive ? ' · Can drive' : ''}</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-soft"><Phone size={13} aria-hidden /> {c.phone || 'No phone added'}</p>
                        {c.phone && c.id !== me.id && (
                          <p className="mt-1.5 flex gap-3 text-sm">
                            <a className="font-medium text-teal-deep hover:underline" href={telHref(c.phone)} aria-label={`Call ${c.name}`}>Call</a>
                            <a className="font-medium text-teal-deep hover:underline" href={smsHref(c.phone, `Hi ${c.name.split(' ')[0]}, `)} aria-label={`Text ${c.name}`}>Text</a>
                          </p>
                        )}
                        <button className="mt-1.5 flex items-center gap-1.5 text-left text-sm font-medium text-teal-deep hover:underline" onClick={() => sendWeek(c)}>
                          <Send size={13} aria-hidden /> Send {c.name.split(' ')[0]} their week
                        </button>
                      </div>
                      <button className="btn-ghost px-2 py-1 text-sm" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}>Edit</button>
                    </div>
                    {c.availability.length ? (
                      <div className="mt-3">
                        {/* Week strip: filled days are usually free; hover a day for the hours. */}
                        <div aria-hidden className="grid grid-cols-7 gap-1">
                          {WEEKDAYS.map((w, day) => {
                            const slots = c.availability.filter((a) => a.day === day);
                            return (
                              <span key={w} title={slots.map((a) => `${a.start}–${a.end}`).join(', ') || 'Not usually free'}
                                className={`flex flex-col items-center rounded-lg py-1 text-[0.68rem] font-semibold ${slots.length ? 'bg-teal text-white dark-ink' : 'bg-mist text-ink-faint'}`}>
                                {w.slice(0, 2)}
                              </span>
                            );
                          })}
                        </div>
                        <p className="sr-only">Usually free: {c.availability.map((a) => `${WEEKDAYS[a.day]} ${a.start} to ${a.end}`).join(', ')}</p>
                        <p aria-hidden className="mt-1.5 text-xs text-ink-faint">{c.availability.map((a) => `${WEEKDAYS[a.day]} ${a.start}–${a.end}`).join(' · ')}</p>
                      </div>
                    ) : <p className="mt-3 text-xs text-ink-faint">No availability set</p>}
                    <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-soft"><span className={`h-1.5 w-1.5 rounded-full ${open ? 'bg-amber' : 'bg-teal'}`} aria-hidden />{open} open task{open === 1 ? '' : 's'}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title="Shared schedule this week" className="xl:col-span-3">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] border-collapse text-sm">
              <caption className="sr-only">Caregiver availability and appointments by day</caption>
              <thead>
                <tr>
                  <th scope="col" className="w-36 py-2 text-left font-medium text-ink-faint" />
                  {week.map((d) => (
                    <th key={ymd(d)} scope="col" className={`py-2 text-center font-medium ${ymd(d) === ymd(new Date()) ? 'text-teal-deep' : 'text-ink-soft'}`}>
                      {WEEKDAYS[d.getDay()]} <span className="text-ink-faint">{d.getDate()}</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-line">
                  <th scope="row" className="py-2 text-left font-medium">Appointments</th>
                  {week.map((d) => {
                    const appts = data.appointments.filter((a) => ymd(a.start) === ymd(d));
                    return <td key={ymd(d)} className="p-1 align-top">{appts.map((a) => <div key={a.id} className="mb-1 rounded bg-ink px-1.5 py-1 text-xs text-paper">{fmtTime(a.start, s)} {a.title}</div>)}</td>;
                  })}
                </tr>
                {caregivers.map((c) => (
                  <tr key={c.id} className="border-t border-line">
                    <th scope="row" className="py-2 text-left font-normal"><span className="flex items-center gap-2"><Avatar person={c} size={22} />{c.name.split(' ')[0]}</span></th>
                    {week.map((d) => {
                      const slots = c.availability.filter((a) => a.day === d.getDay());
                      return (
                        <td key={ymd(d)} className="p-1 align-top">
                          {slots.map((sl, i) => <div key={i} className="mb-1 rounded px-1.5 py-1 text-xs" style={{ background: `${c.color}22`, color: 'var(--ink)' }}>{sl.start}–{sl.end}</div>)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section
          title="Tasks"
          className="xl:col-span-2"
          action={<Segmented label="Task status" value={status} onChange={setStatus} options={[{ value: 'open', label: 'Open' }, { value: 'done', label: 'Done' }, { value: 'all', label: 'All' }]} />}
        >
          <div className="mb-3">
            <label htmlFor="who" className="sr-only">Filter by person</label>
            <select id="who" className="field max-w-xs" value={who} onChange={(e) => setWho(e.target.value)}>
              <option value="all">Everyone</option>
              <option value="none">Unassigned requests</option>
              {caregivers.map((c) => <option key={c.id} value={c.id}>{c.name}{c.id === me.id ? ' (you)' : ''}</option>)}
            </select>
          </div>
          {tasks.length ? <ul className="divide-y divide-line/70">{tasks.map((t) => <TaskRow key={t.id} task={t} />)}</ul> : <Empty icon={<Hand size={18} />} title="No tasks match these filters" />}
          <p className="mt-3 text-xs text-ink-faint">Grocery, meal and ride requests are tasks with a category.</p>
        </Section>

        <Section title="Task completion by caregiver">
          {caregivers.length ? (
            <div className="h-56" role="img" aria-label={chart.map((c) => `${c.name}: ${c.Done} done, ${c.Open} open`).join('; ')}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--line)" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--ink-faint)' }} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: 'var(--ink-faint)' }} />
                  <Tooltip cursor={{ fill: 'var(--mist)' }} contentStyle={{ borderRadius: 6, border: '1px solid var(--line)', fontSize: 13, background: 'var(--card)', color: 'var(--ink)' }} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="Done" stackId="a" fill="var(--teal)" isAnimationActive={!s.reducedMotion} />
                  <Bar dataKey="Open" stackId="a" fill="var(--chart-muted)" radius={[3, 3, 0, 0]} isAnimationActive={!s.reducedMotion} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <Empty icon={<Users size={18} />} title="Add caregivers to see this chart" />}
        </Section>

        <Section title="Activity timeline" className="xl:col-span-3">
          {data.activity.length ? (
            <ol className="relative ml-3 border-l border-line">
              {[...data.activity].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 15).map((ac) => {
                const p = data.people.find((x) => x.id === ac.actorId);
                return (
                  <li key={ac.id} className="mb-4 ml-5">
                    <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-card" style={{ background: p?.color ?? 'var(--ink-faint)' }} aria-hidden />
                    <p className="text-sm"><span className="font-medium">{personName(ac.actorId)}</span> <span className="text-ink-soft">{ac.text}</span></p>
                    <p className="text-xs text-ink-faint">{relDay(ac.at)} · {fmtTime(ac.at, s)}</p>
                  </li>
                );
              })}
            </ol>
          ) : <Empty icon={<Users size={18} />} title="No activity yet" />}
        </Section>
      </div>

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add caregiver' : 'Edit caregiver'}>
        {editing && <CaregiverForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? undefined : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </div>
  );
}

function CaregiverForm({ initial, onDone }: { initial?: Person; onDone: () => void }) {
  const { data, upsert, remove, setSettings } = useStore();
  const [name, setName] = useState(initial?.name ?? '');
  const [relation, setRelation] = useState(initial?.relation ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [canDrive, setCanDrive] = useState(initial?.canDrive ?? true);
  const [slots, setSlots] = useState<Availability[]>(initial?.availability ?? []);
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(e: FormEvent) {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!name.trim()) er.name = 'Enter a name.';
    if (!relation.trim()) er.relation = 'For example: Daughter, Neighbor, Friend.';
    if (phone && !PHONE_RE.test(phone)) er.phone = 'Use digits, spaces and ( ) + - only.';
    if (slots.some((sl) => sl.start >= sl.end)) er.slots = 'Each time slot must end after it starts.';
    setErrors(er);
    if (Object.keys(er).length) return;
    const p: Person = {
      id: initial?.id ?? uid(), name: name.trim(), relation: relation.trim(), phone: phone.trim(), canDrive, role: 'caregiver',
      color: initial?.color ?? COLORS[data.people.length % COLORS.length], availability: slots,
    };
    upsert('people', p, initial ? `updated ${p.name}'s profile` : `added ${p.name} to the care team`);
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="cg-name" error={errors.name}><input id="cg-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
        <Field label="Relationship" htmlFor="cg-rel" error={errors.relation}><input id="cg-rel" className="field" value={relation} onChange={(e) => setRelation(e.target.value)} /></Field>
      </div>
      <Field label="Phone" htmlFor="cg-phone" error={errors.phone} hint="Fictional numbers only in this demo."><input id="cg-phone" className="field" value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={canDrive} onChange={(e) => setCanDrive(e.target.checked)} className="h-4 w-4 accent-[var(--teal)]" /> Can drive to appointments</label>
      <fieldset>
        <legend className="label">Weekly availability</legend>
        <div className="space-y-2">
          {slots.map((sl, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <select aria-label="Day" className="field w-28" value={sl.day} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, day: Number(e.target.value) } : x)))}>
                {WEEKDAYS.map((d, n) => <option key={d} value={n}>{d}</option>)}
              </select>
              <input aria-label="From" type="time" className="field w-32" value={sl.start} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, start: e.target.value } : x)))} />
              <span className="text-ink-faint">to</span>
              <input aria-label="Until" type="time" className="field w-32" value={sl.end} onChange={(e) => setSlots(slots.map((x, j) => (j === i ? { ...x, end: e.target.value } : x)))} />
              <button type="button" className="btn-ghost px-2" onClick={() => setSlots(slots.filter((_, j) => j !== i))} aria-label="Remove time slot">Remove</button>
            </div>
          ))}
        </div>
        {errors.slots && <p className="mt-1 text-xs font-medium text-danger" role="alert">{errors.slots}</p>}
        <button type="button" className="btn-ghost mt-2 px-2" onClick={() => setSlots([...slots, { day: 1, start: '09:00', end: '12:00' }])}><Plus size={15} /> Add time slot</button>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div>{initial && <ConfirmDelete label="Remove caregiver" onConfirm={() => {
          if (data.settings.perspectiveId === initial.id) setSettings({ perspectiveId: data.people.find((p) => p.role === 'patient')?.id ?? data.people[0].id });
          remove('people', initial.id, `removed ${initial.name} from the care team`);
          onDone();
        }} />}</div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={onDone}>Cancel</button>
          <button className="btn-primary">{initial ? 'Save' : 'Add caregiver'}</button>
        </div>
      </div>
    </form>
  );
}
