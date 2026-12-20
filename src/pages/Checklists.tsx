import { useState, type FormEvent } from 'react';
import { ClipboardList, Plus, X } from 'lucide-react';
import type { ChecklistTemplate } from '../types';
import { useStore } from '../store/AppStore';
import { ConfirmDelete, Empty, Field, Modal, PageHeader, Section } from '../components/ui';
import { ChecklistCard } from '../components/shared';
import { uid } from '../utils/date';

export function Checklists() {
  const { data, upsert, remove } = useStore();
  const [newOpen, setNewOpen] = useState(false);
  const [tpl, setTpl] = useState<ChecklistTemplate | 'new' | null>(null);
  const appts = data.appointments.filter((a) => a.status === 'scheduled').sort((a, b) => a.start.localeCompare(b.start));
  const lists = [...data.checklists].sort((a, b) => {
    const sa = data.appointments.find((x) => x.id === a.appointmentId)?.start ?? '9';
    const sb = data.appointments.find((x) => x.id === b.appointmentId)?.start ?? '9';
    return sa.localeCompare(sb);
  });

  return (
    <div>
      <PageHeader eyebrow="Checklists" title="Get ready, step by step">
        <button className="btn-secondary" onClick={() => setTpl('new')}><Plus size={16} /> New template</button>
        <button className="btn-primary" onClick={() => setNewOpen(true)}><Plus size={16} /> New checklist</button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <div className="space-y-5 xl:col-span-2">
          {lists.length === 0 && <div className="card"><Empty icon={<ClipboardList size={18} />} title="No checklists yet"><button className="btn-secondary mt-3" onClick={() => setNewOpen(true)}>Create one</button></Empty></div>}
          {lists.map((l) => (
            <Section
              key={l.id}
              title={l.name}
              action={
                <div className="flex items-center gap-2">
                  <label htmlFor={`att-${l.id}`} className="sr-only">Attached appointment</label>
                  <select
                    id={`att-${l.id}`}
                    className="field w-auto max-w-[13rem] py-1.5"
                    value={l.appointmentId ?? ''}
                    onChange={(e) => upsert('checklists', { ...l, appointmentId: e.target.value || null }, e.target.value ? `attached "${l.name}" to an appointment` : undefined)}
                  >
                    <option value="">Not attached</option>
                    {data.appointments.filter((a) => a.status === 'scheduled' || a.id === l.appointmentId).map((a) => <option key={a.id} value={a.id}>{a.title} · {new Date(a.start).toLocaleDateString()}</option>)}
                  </select>
                  <ConfirmDelete onConfirm={() => remove('checklists', l.id, `deleted checklist "${l.name}"`)} />
                </div>
              }
            >
              <ChecklistCard list={l} showAppointment />
            </Section>
          ))}
        </div>

        <Section title="Templates" className="self-start">
          <p className="mb-3 text-sm text-ink-soft">Reusable lists. Editing a template doesn't change checklists already created from it.</p>
          {data.templates.length === 0 && <p className="text-sm text-ink-faint">No templates.</p>}
          <ul className="divide-y divide-line/70">
            {data.templates.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <p className="text-sm font-medium">{t.name}</p>
                  <p className="text-xs text-ink-faint">{t.items.length} items</p>
                </div>
                <button className="btn-ghost px-2 py-1 text-sm" onClick={() => setTpl(t)}>Edit</button>
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New checklist">
        {newOpen && <NewChecklist appts={appts} onDone={() => setNewOpen(false)} />}
      </Modal>
      <Modal open={!!tpl} onClose={() => setTpl(null)} title={tpl === 'new' ? 'New template' : 'Edit template'}>
        {tpl && <TemplateForm key={tpl === 'new' ? 'new' : tpl.id} initial={tpl === 'new' ? undefined : tpl} onDone={() => setTpl(null)} />}
      </Modal>
    </div>
  );
}

function NewChecklist({ appts, onDone }: { appts: { id: string; title: string; start: string }[]; onDone: () => void }) {
  const { data, upsert } = useStore();
  const [templateId, setTemplateId] = useState(data.templates[0]?.id ?? '');
  const [name, setName] = useState(data.templates[0]?.name ?? '');
  const [appointmentId, setAppointmentId] = useState('');
  const [error, setError] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError('Give the checklist a name.');
    const t = data.templates.find((x) => x.id === templateId);
    upsert('checklists', { id: uid(), name: name.trim(), appointmentId: appointmentId || null, items: (t?.items ?? []).map((text) => ({ id: uid(), text, done: false })) }, `created checklist "${name.trim()}"`);
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Start from" htmlFor="nc-tpl">
        <select id="nc-tpl" className="field" value={templateId} onChange={(e) => { setTemplateId(e.target.value); setName(data.templates.find((t) => t.id === e.target.value)?.name ?? ''); }}>
          {data.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          <option value="">Blank checklist</option>
        </select>
      </Field>
      <Field label="Name" htmlFor="nc-name" error={error}><input id="nc-name" className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field label="Attach to appointment" htmlFor="nc-appt">
        <select id="nc-appt" className="field" value={appointmentId} onChange={(e) => setAppointmentId(e.target.value)}>
          <option value="">Not attached</option>
          {appts.map((a) => <option key={a.id} value={a.id}>{a.title} · {new Date(a.start).toLocaleDateString()}</option>)}
        </select>
      </Field>
      <div className="flex justify-end gap-2 border-t border-line pt-4">
        <button type="button" className="btn-secondary" onClick={onDone}>Cancel</button>
        <button className="btn-primary">Create checklist</button>
      </div>
    </form>
  );
}

function TemplateForm({ initial, onDone }: { initial?: ChecklistTemplate; onDone: () => void }) {
  const { upsert, remove } = useStore();
  const [name, setName] = useState(initial?.name ?? '');
  const [items, setItems] = useState<string[]>(initial?.items.length ? initial.items : ['']);
  const [error, setError] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    const clean = items.map((i) => i.trim()).filter(Boolean);
    if (!name.trim()) return setError('Give the template a name.');
    if (!clean.length) return setError('Add at least one item.');
    upsert('templates', { id: initial?.id ?? uid(), name: name.trim(), items: clean }, initial ? `edited template "${name.trim()}"` : `created template "${name.trim()}"`);
    onDone();
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label="Template name" htmlFor="tp-name"><input id="tp-name" className="field" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
      <fieldset>
        <legend className="label">Items</legend>
        <div className="space-y-2">
          {items.map((it, i) => (
            <div key={i} className="flex gap-2">
              <input aria-label={`Item ${i + 1}`} className="field" value={it} onChange={(e) => setItems(items.map((x, j) => (j === i ? e.target.value : x)))} />
              <button type="button" className="btn-ghost px-2" aria-label={`Remove item ${i + 1}`} onClick={() => setItems(items.length > 1 ? items.filter((_, j) => j !== i) : [''])}><X size={15} /></button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-ghost mt-2 px-2" onClick={() => setItems([...items, ''])}><Plus size={15} /> Add item</button>
      </fieldset>
      {error && <p className="text-sm font-medium text-danger" role="alert">{error}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <div>{initial && <ConfirmDelete onConfirm={() => { remove('templates', initial.id, `deleted template "${initial.name}"`); onDone(); }} />}</div>
        <div className="flex gap-2">
          <button type="button" className="btn-secondary" onClick={onDone}>Cancel</button>
          <button className="btn-primary">Save template</button>
        </div>
      </div>
    </form>
  );
}
