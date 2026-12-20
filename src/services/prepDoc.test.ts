import { describe, expect, it } from 'vitest';
import { categorize, groupQuestions, noteBullets, OTHER, toPlainText } from './prepDoc';

describe('prep document rules', () => {
  it('sorts questions by keyword', () => {
    expect(categorize('Does my insurance need a new authorization form?')).toBe('Insurance & paperwork');
    expect(categorize('Who do I call if a snowstorm means I need to reschedule?')).toBe('Scheduling & logistics');
    expect(categorize('Will my next treatment cycle stay the same?')).toBe('Treatment plan');
    expect(categorize('Will my next treatment cycle stay on the same day of the week?')).toBe('Treatment plan');
    expect(categorize('Hello there')).toBe(OTHER);
  });

  it('groups, skips blanks and adds question marks without changing wording', () => {
    const g = groupQuestions(['  ', 'What should I bring', 'Is parking free?']);
    expect(g.flatMap((x) => x.questions)).toEqual(['Is parking free?', 'What should I bring?']);
  });

  it('splits notes into bullets using only the original text', () => {
    const notes = 'Check in early. Bring the card.\n- Ramp B is closest';
    expect(noteBullets(notes)).toEqual(['Check in early.', 'Bring the card.', 'Ramp B is closest']);
    expect(noteBullets('')).toEqual([]);
  });

  it('renders plain text', () => {
    expect(toPlainText('Prep', [{ heading: 'Notes', lines: ['a'] }])).toBe('Prep\n====\n\nNOTES\n• a');
  });
});
