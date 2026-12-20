import { useEffect, useRef, useState } from 'react';
import { Copy, Share2, ShieldAlert } from 'lucide-react';
import { useStore } from '../store/AppStore';
import { redact, type ShareRequest } from '../services/share';
import { Modal } from './ui';

/** Preview before anything leaves WarmPath: hide phones or addresses, then share or copy. */
export function ShareDialog() {
  const { notify } = useStore();
  const [req, setReq] = useState<ShareRequest | null>(null);
  const [hidePhones, setHidePhones] = useState(false);
  const [hideAddresses, setHideAddresses] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const show = (e: Event) => { setReq((e as CustomEvent<ShareRequest>).detail); setCopyFailed(false); };
    window.addEventListener('warmpath:share', show);
    return () => window.removeEventListener('warmpath:share', show);
  }, []);

  const close = () => setReq(null);
  const phones = req?.sensitive.phones?.filter((p) => req.text.includes(p)) ?? [];
  const addresses = req?.sensitive.addresses?.filter((a) => req.text.includes(a)) ?? [];
  const text = req ? redact(req.text, [...(hidePhones ? phones : []), ...(hideAddresses ? addresses : [])]) : '';
  const canShare = typeof navigator !== 'undefined' && !!navigator.share && window.matchMedia('(pointer: coarse)').matches;

  async function share() {
    try { await navigator.share({ title: req!.title, text }); close(); }
    catch (e) { if ((e as Error).name !== 'AbortError') copy(); }
  }
  async function copy() {
    try { await navigator.clipboard.writeText(text); notify('Copied. Paste it into a text or group chat.'); close(); }
    catch { setCopyFailed(true); requestAnimationFrame(() => ref.current?.select()); } // blocked: let them copy by hand
  }

  return (
    <Modal open={!!req} onClose={close} title={`Share: ${req?.title ?? ''}`}>
      <form onSubmit={(e) => { e.preventDefault(); if (canShare) share(); else copy(); }}>
        <label htmlFor="share-text" className="label">Preview</label>
        <textarea id="share-text" ref={ref} readOnly rows={Math.min(12, text.split('\n').length + 1)} className="field font-mono text-xs" value={text} />
        {copyFailed && <p role="alert" className="mt-2 text-sm text-amber">Your browser blocked copying. The text is selected: press Ctrl+C (⌘C on Mac).</p>}
        {(phones.length > 0 || addresses.length > 0) && (
          <fieldset className="mt-3 space-y-1.5 text-sm">
            <legend className="sr-only">Hide personal details</legend>
            {phones.length > 0 && <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[var(--teal)]" checked={hidePhones} onChange={(e) => setHidePhones(e.target.checked)} /> Hide phone numbers ({phones.length})</label>}
            {addresses.length > 0 && <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4 accent-[var(--teal)]" checked={hideAddresses} onChange={(e) => setHideAddresses(e.target.checked)} /> Hide addresses ({addresses.length})</label>}
          </fieldset>
        )}
        <p className="mt-3 flex items-start gap-2 rounded-md bg-mist px-3 py-2 text-xs text-ink-soft">
          <ShieldAlert size={14} className="mt-0.5 shrink-0" aria-hidden />
          Once sent, anyone in the chat can forward it. Share only with people you trust, and only what they need.
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={close}>Cancel</button>
          {canShare && <button type="button" className="btn-secondary" onClick={copy}><Copy size={15} /> Copy</button>}
          <button className="btn-primary">{canShare ? <><Share2 size={15} /> Share…</> : <><Copy size={15} /> Copy text</>}</button>
        </div>
      </form>
    </Modal>
  );
}
