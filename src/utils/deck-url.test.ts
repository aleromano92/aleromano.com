import { describe, expect, it } from 'vitest';
import { deckUrl, postUrlOfDeck } from './deck-url';

describe('deckUrl', () => {
  it('serves English decks under the unprefixed post path', () => {
    expect(deckUrl('3-career-tips', 'en')).toBe('/posts/3-career-tips/present/');
  });

  it('prefixes Italian decks with the locale', () => {
    expect(deckUrl('3-career-tips', 'it')).toBe('/it/posts/3-career-tips/present/');
  });
});

describe('postUrlOfDeck', () => {
  it('is the post the deck is served under', () => {
    expect(postUrlOfDeck('/posts/3-career-tips/present/')).toBe('/posts/3-career-tips');
    expect(postUrlOfDeck('/it/posts/3-career-tips/present')).toBe('/it/posts/3-career-tips');
  });

  it('undoes deckUrl', () => {
    expect(postUrlOfDeck(deckUrl('about-this-site', 'en'))).toBe('/posts/about-this-site');
  });

  it('is unknown for a deck that is not served under a post, as on the Slidev dev server', () => {
    expect(postUrlOfDeck('/')).toBeNull();
    expect(postUrlOfDeck('/present/')).toBeNull();
    expect(postUrlOfDeck('/posts/presentation/')).toBeNull();
  });
});
