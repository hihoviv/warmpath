import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Check, ChevronDown, ChevronUp, Compass, RotateCcw, X } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { DEMO_APPT_ID } from '../data/demo';
import { isActiveRide } from '../services/rides';

const SEED_TASKS = ['k-1', 'k-2', 'k-4', 'k-5'];

/**
 * Guided walkthrough for judges. Each step's checkmark is derived from real app state
 * (or from having opened the page), so it only ticks when the action actually happened.
 */
export function DemoGuide() {
  const { data, setSettings, markVisited, resetDemo } = useStore();
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1280); // don't cover content on smaller screens
  const visited = data.guideVisited ?? [];

  useEffect(() => {
    if (pathname === '/') markVisited('dashboard');
    if (pathname === `/appointments/${DEMO_APPT_ID}`) markVisited('appointment');
    if (pathname === '/winter') markVisited('weather');
  }, [pathname, markVisited]);

  if (!data.settings.showGuide) return null;
  const demoAppt = data.appointments.find((a) => a.id === DEMO_APPT_ID);
  const checklist = data.checklists.find((c) => c.appointmentId === DEMO_APPT_ID);

  const steps = [
    { label: 'Open the dashboard', to: '/', done: visited.includes('dashboard') },
    { label: 'Review the infusion appointment', to: `/appointments/${DEMO_APPT_ID}`, done: visited.includes('appointment') },
    { label: 'Check the weather for that day', to: '/winter', done: visited.includes('weather') },
    { label: 'Create a backup ride', to: `/appointments/${DEMO_APPT_ID}`, done: data.transports.some((t) => t.appointmentId === DEMO_APPT_ID && t.kind === 'backup' && isActiveRide(t)) },
    { label: 'Assign a task to a caregiver', to: '/care-team', done: data.tasks.some((t) => t.assigneeId && !SEED_TASKS.includes(t.id)) },
    { label: 'Complete the prep checklist', to: `/appointments/${DEMO_APPT_ID}`, done: !!checklist && checklist.items.length > 0 && checklist.items.every((i) => i.done) },
    { label: 'Generate the prep sheet', to: `/prep?appointment=${DEMO_APPT_ID}`, done: visited.includes('prep') },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);

  return (
    <aside aria-label="Demo guide" className="no-print fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-30 w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-line bg-card shadow-xl lg:bottom-4">
      <div className="flex items-center gap-2 border-b border-line px-4 py-3">
        <Compass size={17} className="text-teal" aria-hidden />
        <div className="mr-auto">
          <p className="text-sm font-semibold">Demo walkthrough</p>
          <p className="text-xs text-ink-faint">{doneCount} of {steps.length} steps · fictional data</p>
        </div>
        <button className="btn-ghost px-1.5 py-1" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand demo guide' : 'Collapse demo guide'} aria-expanded={!collapsed}>
          {collapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        <button className="btn-ghost px-1.5 py-1" onClick={() => setSettings({ showGuide: false })} aria-label="Hide demo guide"><X size={16} /></button>
      </div>
      {!collapsed && (
        <div className="px-4 py-3 [animation:fade-in_0.2s_ease-out]">
          {!demoAppt ? (
            <p className="text-sm text-ink-soft">The demo appointment was deleted. Reset the demo to follow the walkthrough again.</p>
          ) : (
            <>
              <p className="mb-3 text-sm leading-snug text-ink-soft">Elena has an infusion appointment in three days and snow is in the forecast. Her daughter Jordan is helping her get ready.</p>
              <p className="mb-3 text-xs text-ink-faint">The snowstorm comes from the labeled demo forecast. Switch to live weather any time in Winter planning.</p>
              <ol className="space-y-1">
                {steps.map((s, i) => (
                  <li key={s.label}>
                    <Link
                      to={s.to}
                      className={`flex items-center gap-2.5 rounded px-1.5 py-1 text-sm hover:bg-mist ${s === next ? 'font-medium text-ink' : s.done ? 'text-ink-faint' : 'text-ink-soft'}`}
                    >
                      <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[0.7rem] transition-colors duration-300 ${s.done ? 'border-teal bg-teal text-white' : s === next ? 'border-ink' : 'border-line'}`}>
                        {s.done ? <Check size={12} strokeWidth={3} aria-label="done" className="pop" /> : i + 1}
                      </span>
                      <span className={s.done ? 'line-through decoration-ink-faint/50' : ''}>{s.label}</span>
                    </Link>
                  </li>
                ))}
              </ol>
              {!next && <p className="mt-3 rounded-md bg-teal-wash px-3 py-2 text-sm text-teal-deep">Walkthrough complete. Every step above reflects a real change in the app's data.</p>}
            </>
          )}
          <button className="btn-ghost mt-2 w-full justify-start px-1.5 text-xs" onClick={resetDemo}><RotateCcw size={13} /> Reset demo data</button>
        </div>
      )}
    </aside>
  );
}
