import { describe, expect, it } from 'vitest';
import { deckPdfUrl, deckUrl } from './deck-url';

describe('deckUrl', () => {
  it('serves English decks under the unprefixed post path', () => {
    expect(deckUrl('3-career-tips', 'en')).toBe('/posts/3-career-tips/present/');
  });

  it('prefixes Italian decks with the locale', () => {
    expect(deckUrl('3-career-tips', 'it')).toBe('/it/posts/3-career-tips/present/');
  });
});

describe('deckPdfUrl', () => {
  it("points at the deck's browser exporter", () => {
    expect(deckPdfUrl('about-this-site', 'en')).toBe('/posts/about-this-site/present/#/export');
  });
});
