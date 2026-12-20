/**
 * Hand text to the person to send however they like. On phones this opens the system share
 * sheet (Messages, WhatsApp, email…); elsewhere it copies to the clipboard. WarmPath never sends anything itself.
 */
export async function shareText(title: string, text: string): Promise<'shared' | 'copied' | 'cancelled' | 'shown'> {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.share) {
    try { await navigator.share({ title, text }); return 'shared'; }
    catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  try { await navigator.clipboard.writeText(text); return 'copied'; }
  catch {
    // Clipboard blocked: show the text so it can be copied by hand (see ShareFallback).
    window.dispatchEvent(new CustomEvent('warmpath:share-fallback', { detail: { title, text } }));
    return 'shown';
  }
}

export const shareMessage = { shared: '', cancelled: '', shown: '', copied: 'Copied. Paste it into a text or group chat.' } as const;
