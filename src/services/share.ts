/** Phone numbers and addresses that appear in the text, so the preview can offer to hide them. */
export interface Sensitive { phones?: string[]; addresses?: string[] }
export interface ShareRequest { title: string; text: string; sensitive: Sensitive }

/**
 * Opens the share preview (see ShareDialog). From there the person sends it with the phone's
 * share sheet or copies it. WarmPath never sends anything itself.
 */
export function shareText(title: string, text: string, sensitive: Sensitive = {}) {
  window.dispatchEvent(new CustomEvent<ShareRequest>('warmpath:share', { detail: { title, text, sensitive } }));
}

/** Replace each listed value with "[hidden]". Pure, so it can be tested. */
export function redact(text: string, values: string[]): string {
  return values
    .filter((v) => v && v.trim().length > 2)
    .sort((a, b) => b.length - a.length) // longest first, so a phone inside an address can't break it
    .reduce((t, v) => t.split(v).join('[hidden]'), text);
}
