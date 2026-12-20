import { useLocation } from 'react-router-dom';
import { NAV } from './nav';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import type { Person } from '../types';

/** Accessible modal built on the native <dialog> element (focus trapping and Esc for free). */
export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      // showModal focuses the close button; move focus to the first field so typing works immediately.
      d.querySelector<HTMLElement>('form input, form select, form textarea')?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="modal-title"
      className={`m-auto w-[calc(100%-2rem)] ${wide ? 'max-w-2xl' : 'max-w-lg'} rounded-2xl border border-line bg-card p-0 text-ink shadow-2xl backdrop:bg-ink/40 backdrop:backdrop-blur-[2px]`}
    >
      {open && (
        <div>
          <div className="flex items-center justify-between border-b border-line px-6 py-4">
            <h2 id="modal-title" className="text-xl font-medium">{title}</h2>
            <button className="btn-ghost -mr-2 px-2" onClick={onClose} aria-label="Close dialog"><X size={18} /></button>
          </div>
          <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}

export function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: ReactNode; htmlFor: string }) {
  return (
    <div>
      <label className="label" htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-ink-faint">{hint}</p>}
      {error && <p className="mt-1 text-xs font-medium text-danger" role="alert">{error}</p>}
    </div>
  );
}

export function Avatar({ person, size = 32 }: { person: Pick<Person, 'name' | 'color'>; size?: number }) {
  const initials = person.name.split(' ').map((w) => w[0]).slice(0, 2).join('');
  return (
    <span
      aria-hidden
      className="inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white"
      style={{ width: size, height: size, background: person.color, fontSize: size * 0.38 }}
    >
      {initials}
    </span>
  );
}

export function Progress({ value, label }: { value: number; label: string }) {
  const pct = Math.round(value * 100);
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-mist" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full bg-gradient-to-r from-teal to-teal-deep transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-8 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-frost to-teal-wash text-teal-deep ring-1 ring-line/60">{icon}</div>
      <p className="font-medium text-ink">{title}</p>
      {children && <div className="mt-1 text-sm text-ink-soft">{children}</div>}
    </div>
  );
}

export function Section({ title, action, children, className = '' }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card rise p-5 md:p-6 ${className}`} aria-label={title}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-medium">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PageHeader({ eyebrow, title, children }: { eyebrow?: string; title: string; children?: ReactNode }) {
  // Each page carries its menu icon, so the header and the sidebar read as one system.
  const { pathname } = useLocation();
  const Icon = NAV.find((n) => n.to !== '/' && pathname.startsWith(n.to))?.icon;
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-end gap-4">
        {Icon && (
          <span aria-hidden className="page-badge hidden h-[3.6rem] w-[3.6rem] shrink-0 items-center justify-center rounded-2xl text-white sm:flex">
            <Icon size={26} strokeWidth={1.6} />
          </span>
        )}
        <div>
          {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
          <h1 className="text-[2rem] font-normal leading-[1.08] md:text-[2.75rem]">{title}</h1>
        </div>
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

/** Two-step delete: first click asks, second confirms. Avoids accidental data loss. */
export function ConfirmDelete({ onConfirm, label = 'Delete', confirmLabel = 'Yes, delete' }: { onConfirm: () => void; label?: string; confirmLabel?: string }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className="btn-danger" onClick={() => setAsking(true)}>{label}</button>;
  return (
    <span className="inline-flex items-center gap-1" role="group" aria-label="Confirm">
      <span className="text-sm text-ink-soft">Are you sure?</span>
      <button type="button" className="btn-danger font-semibold" onClick={onConfirm} autoFocus>{confirmLabel}</button>
      <button type="button" className="btn-ghost" onClick={() => setAsking(false)}>Cancel</button>
    </span>
  );
}

export function Toggle({ checked, onChange, label, description, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string; id: string }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-ink">{label}</label>
        {description && <p className="text-sm text-ink-soft">{description}</p>}
      </div>
      <button
        id={id}
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors ${checked ? 'border-teal bg-teal' : 'border-line bg-mist'}`}
      >
        <span className={`absolute top-0.5 h-[18px] w-[18px] rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

export function Segmented<T extends string | number>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-xl border border-line bg-mist p-1">
      {options.map((o) => (
        <button
          key={String(o.value)}
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${value === o.value ? 'bg-card text-ink shadow-[0_1px_3px_rgb(var(--shadow-color)/0.12)]' : 'text-ink-soft hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
