import { useEffect, useRef, useState } from 'react';
import { Modal } from './ui';

/** When the browser blocks the clipboard, shows the message selected so it can be copied by hand. */
export function ShareFallback() {
  const [msg, setMsg] = useState<{ title: string; text: string } | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const show = (e: Event) => setMsg((e as CustomEvent).detail);
    window.addEventListener('warmpath:share-fallback', show);
    return () => window.removeEventListener('warmpath:share-fallback', show);
  }, []);
  useEffect(() => { if (msg) requestAnimationFrame(() => ref.current?.select()); }, [msg]);
  return (
    <Modal open={!!msg} onClose={() => setMsg(null)} title={`Copy: ${msg?.title ?? ''}`}>
      <form onSubmit={(e) => { e.preventDefault(); setMsg(null); }}>
        <label htmlFor="share-text" className="label">Your browser didn't allow automatic copying. The text is selected: press Ctrl+C (⌘C on Mac), then paste it into a text or group chat.</label>
        <textarea id="share-text" ref={ref} readOnly rows={Math.min(14, (msg?.text.split('\n').length ?? 3) + 1)} className="field font-mono text-xs" value={msg?.text ?? ''} />
        <div className="mt-4 flex justify-end"><button className="btn-primary">Done</button></div>
      </form>
    </Modal>
  );
}
