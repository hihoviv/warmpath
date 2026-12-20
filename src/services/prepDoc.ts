// Rule-based (not AI) appointment preparation sheet. It only reorganises what the user
// typed: questions are sorted by keyword, notes are split into bullet points. It never
// adds facts, interprets symptoms or suggests treatment.

export const QUESTION_CATEGORIES = [
  { name: 'Scheduling & logistics', words: ['schedule', 'reschedul', 'time', 'long', 'when', 'appointment', 'entrance', 'parking', 'ride', 'drive', 'snow', 'storm', 'weather', 'icy', 'road', 'cancel', 'call', 'arrive', 'early', 'late'] },
  { name: 'Insurance & paperwork', words: ['insurance', 'authorization', 'form', 'bill', 'cost', 'pay', 'copay', 'paperwork', 'document', 'records', 'referral', 'coverage'] },
  { name: 'Treatment plan', words: ['treatment', 'cycle', 'infusion', 'dose', 'medication', 'medicine', 'therapy', 'scan', 'test', 'result', 'lab', 'plan'] },
  { name: 'Comfort & daily life', words: ['comfort', 'bring', 'eat', 'food', 'sleep', 'work', 'exercise', 'warm', 'cold', 'tired', 'energy', 'home', 'family'] },
] as const;

export const OTHER = 'Other questions';

export function categorize(question: string): string {
  const q = question.toLowerCase();
  let best: string = OTHER;
  let bestScore = 0;
  for (const c of QUESTION_CATEGORIES) {
    const score = c.words.filter((w) => q.includes(w)).length;
    if (score > bestScore) { best = c.name; bestScore = score; }
  }
  return best;
}

export function groupQuestions(questions: string[]): { category: string; questions: string[] }[] {
  const order = [...QUESTION_CATEGORIES.map((c) => c.name), OTHER];
  const groups = new Map<string, string[]>();
  for (const raw of questions) {
    const q = raw.trim();
    if (!q) continue;
    const c = categorize(q);
    groups.set(c, [...(groups.get(c) ?? []), q.endsWith('?') ? q : q + '?']);
  }
  return order.filter((c) => groups.has(c)).map((category) => ({ category, questions: groups.get(category)! }));
}

/** Split free-text notes into short bullet points, keeping the user's own words. */
export function noteBullets(notes: string): string[] {
  return notes
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((s) => s.trim().replace(/^[-•*]\s*/, ''))
    .filter(Boolean);
}

export interface PrepSection { heading: string; lines: string[] }

export function toPlainText(title: string, sections: PrepSection[]): string {
  return [title, '='.repeat(title.length), '', ...sections.flatMap((s) => [s.heading.toUpperCase(), ...s.lines.map((l) => `• ${l}`), ''])].join('\n').trim();
}
