import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { stripHtmlToPlainText, getMarkdownReadingTime } from './reading-time';

describe('reading-time properties', () => {
  it('getMarkdownReadingTime always returns a whole number of at least 1 minute', () => {
    fc.assert(
      fc.property(fc.string(), (content) => {
        const minutes = getMarkdownReadingTime(content);
        return Number.isInteger(minutes) && minutes >= 1;
      })
    );
  });

  it('getMarkdownReadingTime never throws and never returns NaN, even for unicode/whitespace', () => {
    fc.assert(
      fc.property(fc.oneof(fc.string(), fc.string({ unit: 'binary' }), fc.constantFrom('', '   ', '\n\t')), (content) => {
        expect(Number.isFinite(getMarkdownReadingTime(content))).toBe(true);
      })
    );
  });

  it('stripHtmlToPlainText leaves no tag behind when the text holds no entities', () => {
    fc.assert(
      fc.property(fc.string().filter((content) => !content.includes('&')), (content) => {
        const out = stripHtmlToPlainText(content);
        return typeof out === 'string' && !/<[^>]+>/.test(out);
      })
    );
  });

  it('stripHtmlToPlainText output is trimmed (no leading/trailing whitespace)', () => {
    fc.assert(
      fc.property(fc.string(), (content) => {
        const out = stripHtmlToPlainText(content);
        return out === out.trim();
      })
    );
  });
});
