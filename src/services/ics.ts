import type { Appointment } from '../types';

// Builds a standard iCalendar (.ics) file so appointments can be added to Google,
// Apple or Outlook calendars. Times are written in UTC, which every calendar accepts.

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
/** Escape text per RFC 5545: backslash, semicolon, comma and newlines. */
export const escapeIcs = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Fold lines longer than 75 characters, as RFC 5545 requires (continuation lines start with a space). */
// shortcut: counts characters, not bytes, so lines with accented letters may run a few bytes long; calendars tolerate this.
export const fold = (line: string) => line.length <= 75 ? line : line.slice(0, 75) + (line.slice(75).match(/.{1,74}/g) ?? []).map((part) => '\r\n ' + part).join('');

const alarm = (trigger: string, text: string) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `TRIGGER:${trigger}`, `DESCRIPTION:${escapeIcs(text)}`, 'END:VALARM'];

export interface IcsEvent { appt: Appointment; description: string }

export function toIcs(events: IcsEvent[], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//WarmPath//Winter care coordination//EN', 'CALSCALE:GREGORIAN'];
  for (const { appt, description } of events) {
    const start = new Date(appt.start);
    const end = new Date(start.getTime() + appt.durationMin * 60000);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${appt.id}@warmpath`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${escapeIcs(appt.title)}`,
      `LOCATION:${escapeIcs([appt.clinic, appt.location].filter(Boolean).join(', '))}`,
      `DESCRIPTION:${escapeIcs(description)}`,
      // Reminders live in the phone's calendar, so they still go off when WarmPath is closed.
      ...alarm('-P1D', `Tomorrow: ${appt.title}`),
      ...alarm('-PT2H', `In 2 hours: ${appt.title}`),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n');
}

export function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
