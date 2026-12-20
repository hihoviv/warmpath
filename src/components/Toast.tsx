import { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { useStore } from '../store/AppStore';

/** Confirms each change, and offers Undo right after a delete. Announced to screen readers. */
export function Toast() {
  const { notice, dismissNotice, undo } = useStore();

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(dismissNotice, notice.undoable ? 8000 : 4000);
    return () => clearTimeout(t);
  }, [notice, dismissNotice]);

  return (
    <div role="status" aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 top-16 z-[60] flex justify-center px-4 lg:bottom-6 lg:top-auto lg:left-64 lg:justify-start lg:px-10">
      {notice && (
        <div key={notice.id} className="[animation:toast-in_0.3s_var(--ease-out)] pointer-events-auto flex max-w-md items-center gap-3 rounded-lg bg-ink py-2.5 pl-4 pr-2 text-sm text-paper shadow-xl">
          <CheckCircle2 size={16} className="shrink-0 text-[#9fd0ca]" aria-hidden />
          <span className="min-w-0 flex-1">{notice.text}</span>
          {notice.undoable && <button className="rounded px-2 py-1 font-semibold text-[#9fd0ca] hover:bg-white/10" onClick={undo}>Undo</button>}
          <button className="rounded p-1 text-paper/70 hover:bg-white/10 hover:text-paper" onClick={dismissNotice} aria-label="Dismiss"><X size={15} /></button>
        </div>
      )}
    </div>
  );
}
