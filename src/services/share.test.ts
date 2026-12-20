import { describe, expect, it } from 'vitest';
import { redact } from './share';

describe('redact', () => {
  it('hides every occurrence of each value', () => {
    expect(redact('Call (555) 010-4417 or (555) 010-4417. 12 Elm St.', ['(555) 010-4417', '12 Elm St'])).toBe('Call [hidden] or [hidden]. [hidden].');
  });
  it('ignores empty and very short values', () => {
    expect(redact('Home at 9', ['', 'at'])).toBe('Home at 9');
  });
});
