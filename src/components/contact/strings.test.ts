import { describe, expect, it } from 'vitest';
import { VALID_REASONS } from '../../scripts/contact-form';
import { contactStrings, REASON_ORDER } from './strings';

describe('the contact page texts', () => {
  it('offer every reason the form accepts, once', () => {
    expect([...REASON_ORDER].sort()).toEqual([...VALID_REASONS].sort());
  });

  it('name every reason in both languages', () => {
    for (const language of ['en', 'it'] as const) {
      const t = contactStrings(language);
      for (const reason of REASON_ORDER) expect(t.reasons[reason]).not.toBe('');
    }
  });

  it('point both LinkedIn hints at the same profile, opened in a new tab', () => {
    for (const language of ['en', 'it'] as const) {
      const { helpers } = contactStrings(language);
      for (const hint of [helpers.consultancy, helpers.job]) {
        expect(hint).toContain('href="https://www.linkedin.com/in/alessandroromano92"');
        expect(hint).toContain('rel="noopener noreferrer"');
      }
    }
  });

  it('have the same keys in both languages', () => {
    expect(Object.keys(contactStrings('it'))).toEqual(Object.keys(contactStrings('en')));
    expect(Object.keys(contactStrings('it').alerts)).toEqual(Object.keys(contactStrings('en').alerts));
  });
});
