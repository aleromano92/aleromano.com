import { describe, expect, it } from 'vitest';
import { requestedAddress } from './requested-address';

describe('the address a visitor asked for', () => {
  it('is the path alone, without the site or the query string', () => {
    expect(requestedAddress('https://aleromano.com/posts/missing?utm=1#top')).toBe('/posts/missing');
    expect(requestedAddress(new URL('https://aleromano.com/it/niente'))).toBe('/it/niente');
  });

  it('reads as it was typed, not as it was encoded', () => {
    expect(requestedAddress('https://aleromano.com/caff%C3%A8%20nero')).toBe('/caffè nero');
  });

  it('keeps an address that cannot be decoded as it came', () => {
    expect(requestedAddress('https://aleromano.com/100%25%ZZ')).toBe('/100%25%ZZ');
  });

  it('never carries markup as anything but text, and drops control characters', () => {
    expect(requestedAddress('https://aleromano.com/%3Cscript%3Ealert(1)%3C/script%3E')).toBe(
      '/<script>alert(1)</script>',
    );
    expect(requestedAddress('https://aleromano.com/a%0Ab%09c%00d%7Fe')).toBe('/abcde');
  });

  it('is cut with an ellipsis after 96 characters', () => {
    const exact = `/${'a'.repeat(95)}`;
    const longer = `/${'a'.repeat(96)}`;

    expect(requestedAddress(`https://aleromano.com${exact}`)).toBe(exact);
    expect(requestedAddress(`https://aleromano.com${longer}`)).toBe(`/${'a'.repeat(94)}…`);
    expect([...requestedAddress(`https://aleromano.com/${'è'.repeat(200)}`)]).toHaveLength(96);
  });
});
