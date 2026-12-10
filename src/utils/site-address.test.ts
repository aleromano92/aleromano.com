import { describe, expect, it } from 'vitest';
import { publicAddress, SITE_ORIGIN } from './site-address';

describe('the public address of a page', () => {
  it('is on the public site even when the server sees itself as localhost', () => {
    expect(publicAddress('http://localhost:4321/posts/my-post')).toBe('https://aleromano.com/posts/my-post');
    expect(publicAddress(new URL('http://localhost:4321/'))).toBe('https://aleromano.com/');
  });

  it('keeps an address that is already public', () => {
    expect(publicAddress('https://aleromano.com/about/')).toBe('https://aleromano.com/about/');
  });

  it('accepts a bare path', () => {
    expect(publicAddress('/it/blog')).toBe(`${SITE_ORIGIN}/it/blog`);
  });

  it('drops the query string and the fragment, which never name a different page', () => {
    expect(publicAddress('http://localhost:4321/blog?utm_source=x#top')).toBe('https://aleromano.com/blog');
  });
});
