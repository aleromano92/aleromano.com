import { describe, expect, it } from 'vitest';
import { notFoundLanguage } from './not-found-language';

const MISSING = 'https://aleromano.com/event-horizon';

describe('the language of the 404 page', () => {
  it('is the language of the address when the address says it', () => {
    expect(notFoundLanguage('https://aleromano.com/it/niente', null)).toBe('it');
    expect(notFoundLanguage('https://aleromano.com/it/niente', 'https://aleromano.com/blog')).toBe('it');
  });

  it('is English when nothing says otherwise', () => {
    expect(notFoundLanguage(MISSING, null)).toBe('en');
    expect(notFoundLanguage(MISSING, '')).toBe('en');
    expect(notFoundLanguage(MISSING, 'not an address')).toBe('en');
    expect(notFoundLanguage(MISSING, 'https://aleromano.com/blog')).toBe('en');
  });

  it('follows the visitor who came from an Italian page of this site', () => {
    expect(notFoundLanguage(MISSING, 'https://aleromano.com/it/blog')).toBe('it');
    expect(notFoundLanguage(new URL(MISSING), 'https://aleromano.com/it')).toBe('it');
  });

  it('accepts the public hosts when the server sees an internal one', () => {
    const internal = 'http://localhost:4321/event-horizon';

    expect(notFoundLanguage(internal, 'https://aleromano.com/it/blog', ['aleromano.com'])).toBe('it');
    expect(notFoundLanguage(internal, 'http://192.168.7.14:4400/it', [undefined, null, '192.168.7.14:4400'])).toBe('it');
    expect(notFoundLanguage(internal, 'https://aleromano.com/it/blog')).toBe('en');
    expect(notFoundLanguage(internal, 'https://aleromano.com/it/blog', [null, undefined])).toBe('en');
  });

  it('ignores pages of other sites', () => {
    expect(notFoundLanguage(MISSING, 'https://example.com/it/pagina')).toBe('en');
    expect(notFoundLanguage(MISSING, 'https://example.com/it/pagina', ['aleromano.com'])).toBe('en');
  });
});
