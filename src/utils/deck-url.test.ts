import { describe, expect, it } from 'vitest';
import { deckUrl } from './deck-url';

describe('deckUrl', () => {
  it('serves English decks under the unprefixed post path', () => {
    expect(deckUrl('3-career-tips', 'en')).toBe('/posts/3-career-tips/present/');
  });

  it('prefixes Italian decks with the locale', () => {
    expect(deckUrl('3-career-tips', 'it')).toBe('/it/posts/3-career-tips/present/');
  });
});
